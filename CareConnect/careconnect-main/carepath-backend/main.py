from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from ai_assistant import analyze_query
from speec import transcribe_audio_bytes
from translator import translate_to_english, translate_to_languages

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Keeps recent turns per session_id: {session_id: [{"role": "user"|"assistant", "text": "..."}]}
sessions: dict[str, list[dict[str, str]]] = {}
MAX_HISTORY_MESSAGES = 6


class ChatRequest(BaseModel):
    text: str
    languages: list[str] = Field(default_factory=lambda: ["en-IN"])
    session_id: str = "default"


def _run_triage_pipeline(user_text: str, languages: list[str], session_id: str) -> dict:
    history = sessions.get(session_id, [])

    english_input, detected_lang = translate_to_english(user_text)
    context_prefix = ""
    if history:
        recent_lines = "\n".join(
            f"{m['role']}: {m['text']}" for m in history[-MAX_HISTORY_MESSAGES:]
        )
        context_prefix = f"Previous conversation:\n{recent_lines}\n\nCurrent user message: "

    ai_result = analyze_query(f"{context_prefix}{english_input}")
    localized_map = translate_to_languages(ai_result.reply_english, languages)

    updated_history = history + [
        {"role": "user", "text": english_input},
        {"role": "assistant", "text": ai_result.reply_english},
    ]
    sessions[session_id] = updated_history[-MAX_HISTORY_MESSAGES:]

    return {
        "session_id": session_id,
        "detected_language": detected_lang,
        "english_query": english_input,
        "intent_data": {
            "intent": ai_result.intent,
            "care_type": ai_result.care_type,
            "city": ai_result.city,
            "urgency": ai_result.urgency,
        },
        "reply_english": ai_result.reply_english,
        "replies_localized": localized_map,
    }


@app.get("/")
def health_check():
    return {"status": "CarePath AI Backend is running"}


@app.post("/api/chat")
def chat(req: ChatRequest):
    return _run_triage_pipeline(
        user_text=req.text,
        languages=req.languages or ["en-IN"],
        session_id=req.session_id or "default",
    )


@app.post("/api/voice-chat")
async def voice_chat(
    audio: UploadFile = File(...),
    languages: str = Form("en-IN,kn-IN,hi-IN"),
    session_id: str = Form("default"),
):
    lang_list = [code.strip() for code in languages.split(",") if code.strip()] or ["en-IN"]
    audio_bytes = await audio.read()

    transcript, spoken_lang = transcribe_audio_bytes(
        audio_bytes,
        audio.filename or "voice.wav",
    )
    result = _run_triage_pipeline(
        user_text=transcript,
        languages=lang_list,
        session_id=session_id or "default",
    )
    result["spoken_language"] = spoken_lang
    result["transcript"] = transcript
    return result