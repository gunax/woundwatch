"""Parser for MedGemma assessment results."""

import re
from typing import Dict, Any, List


class AssessmentResultParser:
    """Parser for extracting structured data from MedGemma text output."""

    @staticmethod
    def parse(text: str) -> Dict[str, Any]:
        """Parse MedGemma output into structured assessment data.

        Args:
            text: Generated text from MedGemma

        Returns:
            Dictionary with parsed assessment fields
        """
        result = {
            "risk_level": AssessmentResultParser._extract_risk_level(text),
            "risk_score": AssessmentResultParser._extract_risk_score(text),
            "findings": AssessmentResultParser._extract_findings(text),
            "recommendations": AssessmentResultParser._extract_recommendations(text),
            "clinical_notes": AssessmentResultParser._extract_clinical_notes(text),
            "requires_immediate_attention": AssessmentResultParser._extract_urgency(
                text
            ),
        }

        return result

    @staticmethod
    def _extract_risk_level(text: str) -> str:
        """Extract risk level from text.

        Args:
            text: Generated text

        Returns:
            Risk level: low, moderate, high, or critical
        """
        # Look for "RISK LEVEL: [LEVEL]" pattern
        match = re.search(
            r"RISK\s+LEVEL:\s*(LOW|MODERATE|HIGH|CRITICAL)", text, re.IGNORECASE
        )
        if match:
            level = match.group(1).lower()
            return level

        # Fallback: Look for risk level mentioned anywhere
        text_lower = text.lower()
        if "critical" in text_lower or "severe" in text_lower:
            return "critical"
        elif "high" in text_lower:
            return "high"
        elif "moderate" in text_lower or "medium" in text_lower:
            return "moderate"
        else:
            return "low"

    @staticmethod
    def _extract_risk_score(text: str) -> float:
        """Calculate risk score based on risk level.

        Args:
            text: Generated text

        Returns:
            Risk score from 0.0 to 1.0
        """
        risk_level = AssessmentResultParser._extract_risk_level(text)

        # Map risk levels to scores
        score_map = {
            "low": 0.25,
            "moderate": 0.50,
            "high": 0.75,
            "critical": 0.95,
        }

        return score_map.get(risk_level, 0.5)

    @staticmethod
    def _extract_findings(text: str) -> List[str]:
        """Extract findings from text.

        Args:
            text: Generated text

        Returns:
            List of findings
        """
        findings = []

        # Look for FINDINGS section
        findings_match = re.search(
            r"FINDINGS?:\s*(.*?)(?=\n\n|RECOMMENDATIONS?:|CLINICAL NOTES?:|IMMEDIATE|$)",
            text,
            re.IGNORECASE | re.DOTALL,
        )

        if findings_match:
            findings_text = findings_match.group(1)

            # Extract bulleted items
            bullets = re.findall(
                r"[-•*]\s*(.+?)(?=\n[-•*]|\n\n|$)", findings_text, re.DOTALL
            )
            for bullet in bullets:
                clean = bullet.strip().replace("\n", " ")
                if clean:
                    findings.append(clean)

        # If no findings found, use fallback
        if not findings:
            findings = ["Assessment completed - see clinical notes for details"]

        return findings

    @staticmethod
    def _extract_recommendations(text: str) -> List[str]:
        """Extract recommendations from text.

        Args:
            text: Generated text

        Returns:
            List of recommendations
        """
        recommendations = []

        # Look for RECOMMENDATIONS section
        rec_match = re.search(
            r"RECOMMENDATIONS?:\s*(.*?)(?=\n\n|CLINICAL NOTES?:|IMMEDIATE|$)",
            text,
            re.IGNORECASE | re.DOTALL,
        )

        if rec_match:
            rec_text = rec_match.group(1)

            # Extract bulleted items
            bullets = re.findall(
                r"[-•*]\s*(.+?)(?=\n[-•*]|\n\n|$)", rec_text, re.DOTALL
            )
            for bullet in bullets:
                clean = bullet.strip().replace("\n", " ")
                if clean:
                    recommendations.append(clean)

        # If no recommendations found, use fallback
        if not recommendations:
            recommendations = [
                "Consult with healthcare provider for personalized guidance"
            ]

        return recommendations

    @staticmethod
    def _extract_clinical_notes(text: str) -> str:
        """Extract clinical notes from text.

        Args:
            text: Generated text

        Returns:
            Clinical notes text
        """
        # Look for CLINICAL NOTES section
        notes_match = re.search(
            r"CLINICAL NOTES?:\s*(.*?)(?=\n\nIMMEDIATE|$)",
            text,
            re.IGNORECASE | re.DOTALL,
        )

        if notes_match:
            notes = notes_match.group(1).strip()
            # Clean up extra whitespace
            notes = re.sub(r"\s+", " ", notes)
            return notes

        # Fallback: use entire text
        return text.strip()

    @staticmethod
    def _extract_urgency(text: str) -> bool:
        """Extract whether immediate attention is required.

        Args:
            text: Generated text

        Returns:
            True if immediate attention required, False otherwise
        """
        # Look for "IMMEDIATE ATTENTION REQUIRED: Yes/No" pattern
        match = re.search(
            r"IMMEDIATE\s+ATTENTION\s+REQUIRED:\s*(YES|NO)", text, re.IGNORECASE
        )

        if match:
            return match.group(1).upper() == "YES"

        # Fallback: look for urgent keywords
        urgent_keywords = [
            "immediate",
            "urgent",
            "emergency",
            "critical",
            "severe",
            "call doctor immediately",
            "seek medical attention",
        ]

        text_lower = text.lower()
        return any(keyword in text_lower for keyword in urgent_keywords)
