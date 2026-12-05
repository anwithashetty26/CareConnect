import io
import os
from dotenv import load_dotenv
from sarvamai import SarvamAI

load_dotenv()
client = SarvamAI(api_subscription_key=os.getenv("SARVAM_API_KEY"))


def transcribe_audio_bytes(audio_bytes: bytes, filename: str = "voice.wav") -> tuple[str, str]:
    if not audio_bytes:
        return "", "auto"

    audio_file = io.BytesIO(audio_bytes)
    audio_file.name = filename

    response = client.speech_to_text.transcribe(
        file=audio_file,
        model="saaras:v4",
        language_code="unknown",
    )

    transcript = getattr(response, "transcript", "") or ""
    detected_lang = getattr(response, "language_code", None) or "auto"
    return transcript.strip(), detected_lang