import os
from dotenv import load_dotenv
from sarvamai import SarvamAI

load_dotenv()
client = SarvamAI(api_subscription_key=os.getenv("SARVAM_API_KEY"))

def translate_to_english(text: str) -> tuple[str, str]:
    clean_text = (text or "").strip()
    if not clean_text:
        return "", "en-IN"
    try:
        response = client.text.translate(
            input=clean_text,
            source_language_code="auto",
            target_language_code="en-IN",
            model="mayura:v1",
        )
        translated = getattr(response, "translated_text", None) or clean_text
        detected = getattr(response, "source_language_code", None) or "auto"
        return translated, detected
    except Exception:
        return clean_text, "auto"

def translate_to_languages(text: str, target_languages: list[str]) -> dict[str, str]:
    translations: dict[str, str] = {}
    if not text:
        return translations

    for lang in target_languages:
        clean_lang = (lang or "").strip()
        if not clean_lang:
            continue
        if clean_lang.startswith("en"):
            translations[clean_lang] = text
            continue
        try:
            response = client.text.translate(
                input=text,
                source_language_code="en-IN",
                target_language_code=clean_lang,
                model="sarvam-translate:v1",
            )
            translated = getattr(response, "translated_text", None) or text
            translations[clean_lang] = translated
        except Exception:
            translations[clean_lang] = text

    return translations