# Getting Started
1. Prerequisites

    - Python 3.10+
    - Hugging Face Account: You must visit the MedGemma 4B or 27B model page and accept the license agreement to gain access.
    - GPU: A GPU with at least 16GB VRAM (like an NVIDIA L4 or T4) is recommended for the 4B model. 

2. Setup Environment
```
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
```

# Install dependencies
```
pip install -r requirements.txt
```

3. Authentication
Login to Hugging Face to use your access token: 

```
huggingface-cli login
```
