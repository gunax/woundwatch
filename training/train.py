#!/usr/bin/env python3
"""
LoRA fine-tuning of MedGemma on the SurgWound dataset
for Surgical Site Infection (SSI) prediction.

Quickstart
----------
# 1. See which 'field' values exist in the dataset:
python train.py --explore

# 2. Train on SSI-relevant fields (default, 4B model):
python train.py --output_dir ./output/medgemma-ssi-lora

# 3. Train with the 27B model (needs a cloud GPU with ~80 GB VRAM):
python train.py --model_id google/medgemma-27b-it --output_dir ./output/medgemma27b-ssi-lora

# 4. Train on ALL wound characteristics:
python train.py --output_dir ./output/medgemma-ssi-lora --no_filter

# 5. Train on specific fields (use substrings, case-insensitive):
python train.py --fields "infection" "healing" --output_dir ./output/medgemma-ssi-lora
"""

import argparse
import base64
import io
import os
from dataclasses import dataclass
from typing import Any, Dict, List, Optional

import torch
from datasets import load_dataset
from peft import LoraConfig, get_peft_model
from PIL import Image
from torch.utils.data import Dataset
from transformers import (
    AutoModelForImageTextToText,
    AutoProcessor,
    BitsAndBytesConfig,
    Trainer,
    TrainingArguments,
)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

DEFAULT_MODEL_ID = "google/medgemma-1.5-4b-it"
DATASET_ID = "xuxuxuxuxu/SurgWound"

# Substrings matched (case-insensitive) against the dataset's 'field' column.
#
# Actual fields in SurgWound and their SSI relevance:
#   'Infection Risk Assessment' ← PRIMARY: direct SSI risk label          (480 train)
#   'Healing Status'            ← impaired healing is a key SSI indicator (480 train)
#   'Erythema'                  ← redness is a classic SSI sign           (463 train)
#   'Exudate Type'              ← purulent exudate indicates infection     (437 train)
#   'Edema'                     ← swelling is an SSI sign                 (378 train)
#   'Urgency Level'             ← downstream of infection, less direct    (480 train)
#   'Medical Report'            ← text-based, not image-grounded          (480 train)
#   'Wound Location'            ← anatomical only, not predictive         (368 train)
#   'Closure Method'            ← procedural, not predictive              (349 train)
#
# Default: train on the five clinically relevant SSI indicators.
DEFAULT_SSI_FIELDS = [
    "infection risk assessment",
    "healing status",
    "erythema",
    "exudate type",
    "edema",
]

# LoRA target modules for the Gemma 3 language-model layers.
# Add vision-encoder layers ("k_proj", "q_proj", "v_proj", "out_proj")
# to --lora_vision if you want to adapt the SigLIP encoder as well.
LM_TARGET_MODULES = [
    "q_proj",
    "k_proj",
    "v_proj",
    "o_proj",
    "gate_proj",
    "up_proj",
    "down_proj",
]


# ---------------------------------------------------------------------------
# Data helpers
# ---------------------------------------------------------------------------

def decode_image(raw) -> Image.Image:
    """Convert base64 string, bytes, dict, or PIL Image → RGB PIL Image."""
    if isinstance(raw, Image.Image):
        return raw.convert("RGB")
    if isinstance(raw, dict):
        raw = raw.get("bytes") or raw.get("path")
    if isinstance(raw, str):
        try:
            raw = base64.b64decode(raw)
        except Exception:
            raw = raw.encode("latin1")
    if isinstance(raw, (bytes, bytearray)):
        return Image.open(io.BytesIO(raw)).convert("RGB")
    raise ValueError(f"Cannot decode image from type {type(raw)}")


def format_options(options: List[str]) -> str:
    letters = "ABCDEFGHIJ"
    return "\n".join(f"{letters[i]}. {opt}" for i, opt in enumerate(options))


def answer_to_letter(answer: str, options: List[str]) -> str:
    """Map a full-text answer to its option letter (A/B/C…)."""
    for i, opt in enumerate(options):
        if str(opt).strip().lower() == str(answer).strip().lower():
            return "ABCDEFGHIJ"[i]
    return str(answer)  # fallback if no match


# ---------------------------------------------------------------------------
# Dataset
# ---------------------------------------------------------------------------

class SurgWoundDataset(Dataset):
    """
    Wraps a Hugging Face SurgWound split.

    Each sample becomes a two-turn conversation:
      user  → wound image + multiple-choice question
      model → single letter answer (A / B / C …)

    Labels are masked for the user prompt so the loss is computed only on
    the model's answer tokens.
    """

    def __init__(self, hf_dataset, processor, max_length: int = 2048):
        self.data = hf_dataset
        self.processor = processor
        self.max_length = max_length

    def __len__(self) -> int:
        return len(self.data)

    def __getitem__(self, idx: int) -> Dict[str, Any]:
        sample = self.data[idx]

        # --- image ---
        image = decode_image(sample["image"])

        # --- question + options ---
        options: List[str] = sample.get("options") or []
        question: str = sample.get("question") or (
            f"Evaluate the following surgical wound characteristic: "
            f"{sample.get('field', 'wound status')}."
        )
        answer: str = str(sample.get("answer", "")).strip()

        if options:
            question = (
                f"{question}\n\n"
                f"{format_options(options)}\n\n"
                "Respond with just the letter of the correct answer."
            )
            answer = answer_to_letter(answer, options)

        # --- chat messages ---
        messages = [
            {
                "role": "user",
                "content": [
                    {"type": "image", "image": image},
                    {"type": "text", "text": question},
                ],
            },
            {
                "role": "assistant",
                "content": [{"type": "text", "text": answer}],
            },
        ]

        # --- tokenise full conversation ---
        full = self.processor.apply_chat_template(
            messages,
            add_generation_prompt=False,
            tokenize=True,
            return_dict=True,
            return_tensors="pt",
            truncation=True,
            max_length=self.max_length,
        )
        input_ids = full["input_ids"].squeeze(0)          # (seq_len,)
        attention_mask = full["attention_mask"].squeeze(0)
        pixel_values = full.get("pixel_values")
        if pixel_values is not None:
            pixel_values = pixel_values.squeeze(0)
        # Gemma 3 requires token_type_ids during training to distinguish
        # image tokens (1) from text tokens (0).
        token_type_ids = full.get("token_type_ids")
        if token_type_ids is not None:
            token_type_ids = token_type_ids.squeeze(0)

        # --- label masking ---
        # Only compute loss on the answer tokens (+ EOS).  We find where the
        # answer starts by tokenising just the answer text (no special tokens)
        # and counting from the end of the sequence.
        answer_token_ids = self.processor.tokenizer(
            answer, add_special_tokens=False
        )["input_ids"]
        answer_len = len(answer_token_ids)

        labels = input_ids.clone()
        # Mask everything before the answer (leave ~answer_len + 2 for
        # end-of-turn / eos tokens that follow the answer).
        prompt_end = max(0, len(input_ids) - answer_len - 2)
        labels[:prompt_end] = -100

        result = {
            "input_ids": input_ids,
            "attention_mask": attention_mask,
            "labels": labels,
        }
        if pixel_values is not None:
            result["pixel_values"] = pixel_values
        if token_type_ids is not None:
            result["token_type_ids"] = token_type_ids

        return result


# ---------------------------------------------------------------------------
# Data collator
# ---------------------------------------------------------------------------

@dataclass
class PaddingCollator:
    """Right-pads input_ids / attention_mask; fills labels gaps with -100."""

    pad_token_id: int

    def __call__(self, samples: List[Dict[str, Any]]) -> Dict[str, torch.Tensor]:
        max_len = max(s["input_ids"].shape[0] for s in samples)
        bs = len(samples)

        input_ids     = torch.full((bs, max_len), self.pad_token_id, dtype=torch.long)
        attention_mask = torch.zeros(bs, max_len, dtype=torch.long)
        labels         = torch.full((bs, max_len), -100, dtype=torch.long)

        for i, s in enumerate(samples):
            n = s["input_ids"].shape[0]
            input_ids[i, :n]      = s["input_ids"]
            attention_mask[i, :n] = s["attention_mask"]
            labels[i, :n]         = s["labels"]

        batch: Dict[str, torch.Tensor] = {
            "input_ids": input_ids,
            "attention_mask": attention_mask,
            "labels": labels,
        }

        if "pixel_values" in samples[0] and samples[0]["pixel_values"] is not None:
            batch["pixel_values"] = torch.stack([s["pixel_values"] for s in samples])

        # Pad token_type_ids with 0 (text token type) for padded positions.
        if "token_type_ids" in samples[0]:
            token_type_ids = torch.zeros(bs, max_len, dtype=torch.long)
            for i, s in enumerate(samples):
                n = s["token_type_ids"].shape[0]
                token_type_ids[i, :n] = s["token_type_ids"]
            batch["token_type_ids"] = token_type_ids

        return batch


# ---------------------------------------------------------------------------
# Dataset loading / filtering
# ---------------------------------------------------------------------------

def load_and_filter(
    fields: Optional[List[str]],
    explore: bool = False,
):
    print(f"Loading dataset: {DATASET_ID}")
    ds = load_dataset(DATASET_ID)

    if explore:
        print("\n=== Dataset overview ===")
        print(ds)
        print("\n=== 'field' values in train split (count  name) ===")
        counts: Dict[str, int] = {}
        for x in ds["train"]:
            f = x.get("field") or "<none>"
            counts[f] = counts.get(f, 0) + 1
        for f, c in sorted(counts.items(), key=lambda kv: -kv[1]):
            print(f"  {c:5d}  {f!r}")
        return None

    if fields:
        lower = [f.lower() for f in fields]
        ds = ds.filter(
            lambda x: any(kw in (x.get("field") or "").lower() for kw in lower),
            desc="Filtering for SSI-relevant fields",
        )
        counts = {k: len(v) for k, v in ds.items()}
        print(f"After filtering: {counts}")

        if all(c == 0 for c in counts.values()):
            print(
                "\nWARNING: No samples matched the field filter. "
                "Re-loading full dataset.\n"
                "Run  python train.py --explore  to see available field names."
            )
            ds = load_dataset(DATASET_ID)

    return ds


# ---------------------------------------------------------------------------
# Main training routine
# ---------------------------------------------------------------------------

def detect_device() -> dict:
    """Return device info and the right dtype flags for TrainingArguments."""
    if torch.cuda.is_available():
        n = torch.cuda.device_count()
        names = [torch.cuda.get_device_name(i) for i in range(n)]
        vram = [torch.cuda.get_device_properties(i).total_memory / 1024**3 for i in range(n)]
        # Check compute capability directly — is_bf16_supported() can return True
        # on Turing (T4) even though it has no native bf16 tensor cores.
        # Native bf16 requires Ampere (8.0) or newer.
        major, _ = torch.cuda.get_device_capability(0)
        bf16_native = major >= 8
        print("\n=== Device ===")
        for i, (name, gb) in enumerate(zip(names, vram)):
            print(f"  GPU {i}: {name}  ({gb:.1f} GB VRAM, compute cap {torch.cuda.get_device_capability(i)[0]}.{torch.cuda.get_device_capability(i)[1]})")
        print(f"  Native bf16 (compute >= 8.0): {bf16_native}")
        print(f"  Using: {'bf16' if bf16_native else 'fp16'}")
        return {"device": "cuda", "bf16": bf16_native, "fp16": not bf16_native}
    elif torch.backends.mps.is_available():
        print("\n=== Device ===")
        print("  Apple Silicon MPS")
        print("  Using: bf16")
        return {"device": "mps", "bf16": True, "fp16": False}
    else:
        print("\n=== Device ===")
        print("  WARNING: No GPU found — running on CPU. Training will be very slow.")
        return {"device": "cpu", "bf16": False, "fp16": False}


def main(args: argparse.Namespace) -> None:

    # ---- explore mode ----
    if args.explore:
        load_and_filter(fields=None, explore=True)
        return

    # ---- load dataset ----
    filter_fields: Optional[List[str]]
    if args.no_filter:
        filter_fields = None
    elif args.fields:
        filter_fields = args.fields
    else:
        filter_fields = DEFAULT_SSI_FIELDS

    ds = load_and_filter(fields=filter_fields)

    # ---- device detection ----
    dev = detect_device()

    # ---- processor ----
    print(f"\nLoading processor: {args.model_id}")
    processor = AutoProcessor.from_pretrained(args.model_id)
    if processor.tokenizer.pad_token_id is None:
        processor.tokenizer.pad_token_id = processor.tokenizer.eos_token_id

    # ---- build torch datasets ----
    train_ds = SurgWoundDataset(ds["train"], processor, args.max_seq_length)

    eval_hf = ds.get("validation") or ds.get("test")
    eval_ds = (
        SurgWoundDataset(eval_hf, processor, args.max_seq_length)
        if eval_hf and len(eval_hf) > 0
        else None
    )

    print(
        f"Train: {len(train_ds)} samples  |  "
        f"Eval: {len(eval_ds) if eval_ds else 0} samples"
    )

    # ---- model ----
    print(f"\nLoading model: {args.model_id}")

    quantization_config = None
    if args.load_in_4bit:
        quantization_config = BitsAndBytesConfig(
            load_in_4bit=True,
            bnb_4bit_compute_dtype=torch.bfloat16,
            bnb_4bit_quant_type="nf4",
            bnb_4bit_use_double_quant=True,
        )
        print("  → 4-bit quantisation enabled (QLoRA)")

    model_dtype = torch.bfloat16 if dev["bf16"] else torch.float16
    model = AutoModelForImageTextToText.from_pretrained(
        args.model_id,
        dtype=model_dtype,
        device_map="auto",
        quantization_config=quantization_config,
    )
    model.enable_input_require_grads()

    # ---- LoRA ----
    target_modules = list(LM_TARGET_MODULES)
    if args.lora_vision:
        # Also adapt the SigLIP vision encoder attention + MLP layers
        target_modules += ["out_proj", "fc1", "fc2"]
        print("  → Vision encoder layers included in LoRA")

    lora_config = LoraConfig(
        r=args.lora_r,
        lora_alpha=args.lora_alpha,
        lora_dropout=args.lora_dropout,
        target_modules=target_modules,
        bias="none",
        task_type="CAUSAL_LM",
    )
    model = get_peft_model(model, lora_config)
    model.print_trainable_parameters()

    # On CUDA, prefetch with worker processes so image decoding doesn't block the GPU.
    # On MPS, multiprocessing data loading causes issues so keep it 0.
    num_workers = args.num_workers if args.num_workers is not None else (
        2 if dev["device"] == "cuda" else 0
    )

    # ---- training args ----
    training_args = TrainingArguments(
        output_dir=args.output_dir,
        num_train_epochs=args.num_train_epochs,
        per_device_train_batch_size=args.batch_size,
        per_device_eval_batch_size=args.batch_size,
        gradient_accumulation_steps=args.grad_accum,
        gradient_checkpointing=True,       # recompute activations → saves ~4-8x memory
        gradient_checkpointing_kwargs={"use_reentrant": False},
        learning_rate=args.learning_rate,
        warmup_ratio=0.05,
        lr_scheduler_type="cosine",
        weight_decay=0.01,
        bf16=dev["bf16"],
        fp16=dev["fp16"],
        logging_steps=10,
        eval_strategy="epoch" if eval_ds is not None else "no",
        save_strategy="epoch",
        save_total_limit=2,
        load_best_model_at_end=eval_ds is not None,
        remove_unused_columns=False,
        dataloader_num_workers=num_workers,
        dataloader_pin_memory=dev["device"] == "cuda",
        report_to=args.report_to,
    )

    collator = PaddingCollator(pad_token_id=processor.tokenizer.pad_token_id)

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=train_ds,
        eval_dataset=eval_ds,
        data_collator=collator,
    )

    # ---- train ----
    print("\nStarting training…")
    trainer.train()

    # ---- save ----
    print(f"\nSaving adapter + processor to {args.output_dir}")
    trainer.save_model(args.output_dir)
    processor.save_pretrained(args.output_dir)
    print("Done.")


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(
        description="LoRA fine-tuning of MedGemma 1.5 4B-IT for SSI prediction"
    )

    # -- model --
    p.add_argument(
        "--model_id",
        default=DEFAULT_MODEL_ID,
        help=(
            "HuggingFace model ID to fine-tune. "
            "Default: google/medgemma-1.5-4b-it (runs on ~20 GB). "
            "For 27B (needs ~80 GB VRAM): google/medgemma-27b-it"
        ),
    )

    # -- exploration --
    p.add_argument(
        "--explore",
        action="store_true",
        help="Print available 'field' values in the dataset and exit (no training).",
    )

    # -- dataset --
    p.add_argument(
        "--no_filter",
        action="store_true",
        help="Train on all wound characteristics (skip SSI field filtering).",
    )
    p.add_argument(
        "--fields",
        nargs="+",
        metavar="KEYWORD",
        help=(
            "Substrings to match against 'field' column (case-insensitive). "
            "Overrides the built-in DEFAULT_SSI_FIELDS list."
        ),
    )

    # -- output --
    p.add_argument(
        "--output_dir",
        default="./output/medgemma-ssi-lora",
        help="Directory for checkpoints and the final adapter.",
    )

    # -- training hyperparams --
    p.add_argument("--num_train_epochs", type=int, default=3)
    p.add_argument(
        "--batch_size",
        type=int,
        default=1,
        help="Per-device batch size. Keep at 1 for a 4B model on a single GPU.",
    )
    p.add_argument(
        "--grad_accum",
        type=int,
        default=8,
        help="Gradient accumulation steps (effective batch = batch_size × grad_accum).",
    )
    p.add_argument("--learning_rate", type=float, default=2e-4)
    p.add_argument(
        "--max_seq_length",
        type=int,
        default=512,
        help=(
            "Max token length per sample. 512 is sufficient for MedGemma wound QA "
            "(256 image tokens + ~100 text tokens). Increase only if you see truncation warnings."
        ),
    )

    # -- LoRA hyperparams --
    p.add_argument("--lora_r", type=int, default=16, help="LoRA rank.")
    p.add_argument(
        "--lora_alpha",
        type=int,
        default=32,
        help="LoRA scaling factor (alpha). Effective scale = alpha / r.",
    )
    p.add_argument("--lora_dropout", type=float, default=0.05)
    p.add_argument(
        "--lora_vision",
        action="store_true",
        help="Also apply LoRA to the SigLIP vision-encoder layers.",
    )

    # -- quantisation --
    p.add_argument(
        "--load_in_4bit",
        action="store_true",
        help="Load model in 4-bit (QLoRA). Requires bitsandbytes. Halves VRAM usage.",
    )

    # -- misc --
    p.add_argument("--num_workers", type=int, default=0)
    p.add_argument(
        "--report_to",
        default="none",
        choices=["none", "wandb", "tensorboard"],
    )

    return p.parse_args()


if __name__ == "__main__":
    main(parse_args())
