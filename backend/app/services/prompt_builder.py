"""Prompt builder for SSI risk assessment."""

from typing import Dict, Any


class SSIPromptBuilder:
    """Builder for SSI (Surgical Site Infection) assessment prompts."""

    BASE_TEMPLATE = """You are a medical AI assistant specialized in surgical site infection (SSI) risk assessment. Analyze the provided wound images and patient information to assess infection risk.

PATIENT INFORMATION:
- Surgery Type: {surgery_type}
- Surgery Date: {surgery_date} (Day {days_post_surgery} post-op)
- Wound Location: {wound_location}

REPORTED SYMPTOMS:
{symptoms_text}

MEDICAL HISTORY:
- Antibiotics: {antibiotics_status}
- Chronic Conditions: {conditions}

ASSESSMENT TASK:
1. Analyze the wound images for signs of infection:
   - Erythema (redness) and extent
   - Edema (swelling)
   - Purulent discharge or exudate
   - Wound dehiscence or separation
   - Tissue necrosis
   - Other abnormalities

2. Correlate visual findings with reported symptoms

3. Provide a structured assessment including:
   - Overall risk level (LOW/MODERATE/HIGH/CRITICAL)
   - Specific findings from images
   - Clinical recommendations
   - Whether immediate medical attention is needed

ADDITIONAL NOTES: {patient_notes}

Please provide your assessment in a clear, structured format with the following sections:
- RISK LEVEL: [LOW/MODERATE/HIGH/CRITICAL]
- FINDINGS: [Bulleted list of observations]
- RECOMMENDATIONS: [Bulleted list of clinical recommendations]
- CLINICAL NOTES: [Detailed explanation]
- IMMEDIATE ATTENTION REQUIRED: [Yes/No]"""

    @staticmethod
    def build_prompt(questionnaire: Dict[str, Any]) -> str:
        """Transform questionnaire data into clinical prompt.

        Args:
            questionnaire: Dictionary containing patient questionnaire data

        Returns:
            Formatted clinical prompt string
        """
        # Extract symptoms (may be None if not collected)
        symptoms = questionnaire.get("symptoms") or {}
        symptoms_text = SSIPromptBuilder._format_symptoms(symptoms)

        # Format antibiotics status (may be None if not collected)
        antibiotics_taken = questionnaire.get("antibiotics_taken") or False
        antibiotics_status = (
            "Currently taking prescribed antibiotics"
            if antibiotics_taken
            else "Not currently taking antibiotics"
        )

        # Format chronic conditions (may be None if not collected)
        conditions_list = questionnaire.get("chronic_conditions") or []
        conditions = ", ".join(conditions_list) if conditions_list else "None reported"

        # Get notes or default
        patient_notes = questionnaire.get("notes", "No additional notes provided")

        # Build prompt
        prompt = SSIPromptBuilder.BASE_TEMPLATE.format(
            surgery_type=SSIPromptBuilder._format_surgery_type(
                questionnaire.get("surgery_type", "Unknown")
            ),
            surgery_date=questionnaire.get("surgery_date", "Unknown"),
            days_post_surgery=questionnaire.get("days_post_surgery", "Unknown"),
            wound_location=SSIPromptBuilder._format_location(
                questionnaire.get("wound_location", "Unknown")
            ),
            symptoms_text=symptoms_text,
            antibiotics_status=antibiotics_status,
            conditions=conditions,
            patient_notes=patient_notes,
        )

        return prompt

    @staticmethod
    def _format_symptoms(symptoms: Dict[str, Any]) -> str:
        """Format symptoms dictionary into readable text.

        Args:
            symptoms: Dictionary of symptom data

        Returns:
            Formatted symptoms text
        """
        lines = []

        # Boolean symptoms
        if "redness" in symptoms:
            lines.append(f"- Redness: {'Yes' if symptoms['redness'] else 'No'}")
        if "swelling" in symptoms:
            lines.append(f"- Swelling: {'Yes' if symptoms['swelling'] else 'No'}")
        if "discharge" in symptoms:
            lines.append(f"- Discharge: {'Yes' if symptoms['discharge'] else 'No'}")
        if "fever" in symptoms:
            lines.append(f"- Fever: {'Yes' if symptoms['fever'] else 'No'}")

        # Pain level
        if "pain_level" in symptoms:
            pain = symptoms["pain_level"]
            lines.append(f"- Pain Level: {pain}/10")

        return "\n".join(lines) if lines else "No specific symptoms reported"

    @staticmethod
    def _format_surgery_type(surgery_type: str) -> str:
        """Format surgery type for better readability.

        Args:
            surgery_type: Raw surgery type string

        Returns:
            Formatted surgery type
        """
        # Replace underscores with spaces and title case
        return surgery_type.replace("_", " ").title()

    @staticmethod
    def _format_location(location: str) -> str:
        """Format wound location for better readability.

        Args:
            location: Raw location string

        Returns:
            Formatted location
        """
        # Replace underscores with spaces and title case
        return location.replace("_", " ").title()
