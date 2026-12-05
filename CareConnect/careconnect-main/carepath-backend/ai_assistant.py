import os
import time
from dotenv import load_dotenv
from google import genai
from google.genai import errors, types
from pydantic import BaseModel

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))


class HealthcareIntent(BaseModel):
    intent: str
    care_type: str
    city: str
    urgency: str
    reply_english: str


def analyze_query(user_text: str) -> HealthcareIntent:
    prompt = f"""
You are CarePath AI, a healthcare navigation assistant.
Analyze this user message: "{user_text}"

Rules:
- intent: 'healthcare_navigation', 'symptom_guidance', or 'emergency'
- care_type: e.g., 'general_health_checkup', 'dental', 'pediatrics', 'cardiology', or 'unknown'
- city: extract city name if mentioned (e.g., 'Mangaluru'), else 'unknown'
- urgency: 'routine', 'urgent', or 'emergency'
- reply_english: Write a warm, 2-sentence reply helping them. NEVER invent hospital names, doctor names, or addresses.
"""

    models = ["gemini-3.5-flash-lite"]
    response = None

    for model_name in models:
        for attempt in range(3):
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=HealthcareIntent,
                    ),
                )
                return HealthcareIntent.model_validate_json(response.text)
            except errors.ServerError as e:
                if e.code == 503 and attempt < 2:
                    time.sleep(1.5 * (attempt + 1))
                    continue
                break
            except errors.ClientError:
                break

    raise RuntimeError("Gemini request failed. Please try again in a moment.")