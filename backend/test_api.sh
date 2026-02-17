#!/bin/bash

echo "=== Testing MedGemma SSI Assessment API ==="
echo ""

# Test 1: Health Check
echo "1. Health Check"
curl -s http://localhost:8000/api/v1/health | python3 -m json.tool
echo ""
echo ""

# Test 2: Create Assessment (with mock image)
echo "2. Creating Assessment..."
echo "   (Note: Using mock image data for testing)"

# Create a small test image
echo "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==" | base64 -d > /tmp/test_wound.png

# Create questionnaire JSON (using valid UUID and all required fields)
cat > /tmp/questionnaire.json << 'EOF'
{
  "patient_id": "550e8400-e29b-41d4-a716-446655440000",
  "surgery_type": "appendectomy",
  "surgery_date": "2026-02-10",
  "wound_location": "lower right abdomen",
  "symptoms": {
    "redness": true,
    "swelling": false,
    "discharge": false,
    "fever": false,
    "pain_level": 6
  },
  "days_post_surgery": 7,
  "antibiotics_taken": true,
  "chronic_conditions": ["diabetes"],
  "notes": "Incision site appears red and tender to touch"
}
EOF

# Submit assessment
RESPONSE=$(curl -s -X POST \
  -H "Content-Type: multipart/form-data" \
  -F "images=@/tmp/test_wound.png" \
  -F "questionnaire=$(cat /tmp/questionnaire.json)" \
  http://localhost:8000/api/v1/assessments)

echo "$RESPONSE" | python3 -m json.tool
echo ""

# Extract assessment ID
ASSESSMENT_ID=$(echo "$RESPONSE" | python3 -c "import sys, json; print(json.load(sys.stdin)['assessment_id'])" 2>/dev/null)

if [ -n "$ASSESSMENT_ID" ]; then
  echo ""
  echo "3. Fetching Assessment Result (ID: $ASSESSMENT_ID)"
  sleep 2  # Wait for background processing
  curl -s "http://localhost:8000/api/v1/assessments/$ASSESSMENT_ID" | python3 -m json.tool
fi

# Cleanup
rm -f /tmp/test_wound.png /tmp/questionnaire.json

echo ""
echo "=== Test Complete ==="
