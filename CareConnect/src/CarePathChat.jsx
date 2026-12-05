import { useEffect, useRef, useState } from "react";

const API_BASE = "http://127.0.0.1:8001";

const LANG_OPTIONS = [
  { key: "en", code: "en-IN", label: "EN" },
  { key: "kn", code: "kn-IN", label: "KN" },
  { key: "hi", code: "hi-IN", label: "HI" },
];

const UI_TEXT = {
  en: {
    title: "CarePath AI Assistant",
    newChat: "+ New",
    placeholder: "Type your symptoms...",
    send: "Send",
    welcome: "Hi! Ask me about your symptoms or healthcare needs.",
    listening: "Recording... tap mic to stop",
  },
  kn: {
    title: "CarePath AI ಸಹಾಯಕ",
    newChat: "+ ಹೊಸದು",
    placeholder: "ನಿಮ್ಮ ರೋಗಲಕ್ಷಣಗಳನ್ನು ಟೈಪ್ ಮಾಡಿ...",
    send: "ಕಳುಹಿಸಿ",
    welcome: "ನಮಸ್ಕಾರ! ನಿಮ್ಮ ರೋಗಲಕ್ಷಣಗಳ ಬಗ್ಗೆ ಕೇಳಿ.",
    listening: "ರೆಕಾರ್ಡಿಂಗ್ ಆಗುತ್ತಿದೆ... ನಿಲ್ಲಿಸಲು ಮೈಕ್ ಒತ್ತಿ",
  },
  hi: {
    title: "CarePath AI सहायक",
    newChat: "+ नया",
    placeholder: "अपने लक्षण लिखें...",
    send: "भेजें",
    welcome: "नमस्ते! अपने लक्षणों या स्वास्थ्य सेवाओं के बारे में पूछें।",
    listening: "रिकॉर्डिंग जारी... रोकने के लिए माइक दबाएं",
  },
};

function createSessionId() {
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function CarePathChat({ language = "en", onLanguageChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeLang, setActiveLang] = useState(language);
  const [sessionId, setSessionId] = useState(() => createSessionId());
  const [text, setText] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  useEffect(() => {
    setActiveLang(language);
  }, [language]);

  const langObj = LANG_OPTIONS.find((l) => l.key === activeLang) || LANG_OPTIONS[0];
  const langCode = langObj.code;
  const labels = UI_TEXT[activeLang] || UI_TEXT.en;

  function handleSelectLang(nextLang) {
    setActiveLang(nextLang);
    if (onLanguageChange) {
      onLanguageChange(nextLang);
    }
  }

  function handleNewChat() {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
    }
    setMessages([]);
    setText("");
    setLoading(false);
    setSessionId(createSessionId());
  }

  function extractReply(data) {
    const shortCode = langCode.split("-")[0];
    const candidateKeys = [langCode, activeLang, shortCode];

    if (data.localized_map && typeof data.localized_map === "object") {
      for (const k of candidateKeys) {
        if (data.localized_map[k]) return data.localized_map[k];
      }
      if (activeLang !== "en") {
        const values = Object.values(data.localized_map).filter(
          (v) => typeof v === "string" && v.trim().length > 0
        );
        if (values.length > 0) return values[0];
      }
    }

    if (data.replies && typeof data.replies === "object") {
      for (const k of candidateKeys) {
        if (data.replies[k]) return data.replies[k];
      }
    }

    return (
      data.reply_localized ||
      data.reply ||
      data.reply_english ||
      JSON.stringify(data)
    );
  }

  async function handleSend(e) {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || loading) return;

    setMessages((prev) => [...prev, { sender: "user", text: clean }]);
    setText("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: clean,
          languages: activeLang === "en" ? ["en-IN"] : [langCode, "en-IN"],
          session_id: sessionId,
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setMessages((prev) => [...prev, { sender: "bot", text: extractReply(data) }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "Could not reach backend on 127.0.0.1:8001." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function toggleMic() {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const audioBlob = new Blob(chunksRef.current, { type: "audio/webm" });
        await sendVoiceAudio(audioBlob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "Microphone access was blocked or unavailable." },
      ]);
    }
  }

  async function sendVoiceAudio(blob) {
    setLoading(true);
    setMessages((prev) => [...prev, { sender: "user", text: "🎤 Voice message" }]);

    try {
      const formData = new FormData();
      formData.append("file", blob, "voice.webm");
      formData.append("audio", blob, "voice.webm");
      formData.append(
        "languages",
        JSON.stringify(activeLang === "en" ? ["en-IN"] : [langCode, "en-IN"])
      );
      formData.append("language", langCode);
      formData.append("session_id", sessionId);

      const res = await fetch(`${API_BASE}/api/voice-chat`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      if (data.transcript) {
        setMessages((prev) => {
          const copy = [...prev];
          if (copy.length > 0 && copy[copy.length - 1].text === "🎤 Voice message") {
            copy[copy.length - 1] = { sender: "user", text: `🎤 "${data.transcript}"` };
          }
          return copy;
        });
      }

      setMessages((prev) => [...prev, { sender: "bot", text: extractReply(data) }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "Voice request failed on /api/voice-chat." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {isOpen && (
        <div
          style={{
            position: "fixed",
            bottom: "88px",
            right: "24px",
            width: "350px",
            maxHeight: "470px",
            backgroundColor: "#ffffff",
            borderRadius: "16px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            zIndex: 1000,
            border: "1px solid #e2e8f0",
            textAlign: "left",
          }}
        >
          <div
            style={{
              backgroundColor: "#2563eb",
              color: "#ffffff",
              padding: "12px 14px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "8px",
              fontWeight: "600",
            }}
          >
            <span style={{ fontSize: "14px" }}>💬 {labels.title}</span>

            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <button
                type="button"
                onClick={handleNewChat}
                title="Start a new chat"
                style={{
                  backgroundColor: "rgba(255, 255, 255, 0.18)",
                  color: "#ffffff",
                  border: "1px solid rgba(255,255,255,0.35)",
                  borderRadius: "6px",
                  padding: "3px 8px",
                  fontSize: "12px",
                  cursor: "pointer",
                  fontWeight: "500",
                }}
              >
                {labels.newChat}
              </button>

              <select
                value={activeLang}
                onChange={(e) => handleSelectLang(e.target.value)}
                aria-label="Chat language"
                style={{
                  backgroundColor: "#1d4ed8",
                  color: "#ffffff",
                  border: "1px solid rgba(255,255,255,0.35)",
                  borderRadius: "6px",
                  padding: "3px 6px",
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                {LANG_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key} style={{ color: "#0f172a" }}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#ffffff",
                  fontSize: "18px",
                  cursor: "pointer",
                  lineHeight: 1,
                }}
              >
                ✕
              </button>
            </div>
          </div>

          <div
            style={{
              padding: "12px",
              flex: 1,
              overflowY: "auto",
              minHeight: "240px",
              maxHeight: "320px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              backgroundColor: "#f8fafc",
            }}
          >
            {messages.length === 0 && (
              <div style={{ color: "#64748b", fontSize: "14px" }}>{labels.welcome}</div>
            )}

            {recording && (
              <div style={{ color: "#dc2626", fontSize: "13px", fontWeight: "500" }}>
                {labels.listening}
              </div>
            )}

            {messages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: msg.sender === "user" ? "flex-end" : "flex-start",
                  backgroundColor: msg.sender === "user" ? "#2563eb" : "#e2e8f0",
                  color: msg.sender === "user" ? "#ffffff" : "#0f172a",
                  padding: "8px 12px",
                  borderRadius: "12px",
                  maxWidth: "82%",
                  fontSize: "14px",
                  lineHeight: "1.4",
                }}
              >
                {msg.text}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            style={{
              display: "flex",
              padding: "10px",
              borderTop: "1px solid #e2e8f0",
              backgroundColor: "#ffffff",
              gap: "6px",
            }}
          >
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={labels.placeholder}
              style={{
                flex: 1,
                padding: "8px 10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
                minWidth: 0,
              }}
            />

            <button
              type="button"
              onClick={toggleMic}
              title={recording ? "Stop recording" : "Speak symptoms"}
              style={{
                backgroundColor: recording ? "#dc2626" : "#f1f5f9",
                color: recording ? "#ffffff" : "#0f172a",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                padding: "8px 10px",
                cursor: "pointer",
                fontSize: "15px",
              }}
            >
              {recording ? "⏹" : "🎤"}
            </button>

            <button
              type="submit"
              disabled={loading}
              style={{
                backgroundColor: "#2563eb",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                padding: "8px 12px",
                cursor: "pointer",
                fontWeight: "500",
              }}
            >
              {loading ? "..." : labels.send}
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title="Chat with CarePath AI"
        style={{
          position: "fixed",
          bottom: "24px",
          right: "24px",
          width: "56px",
          height: "56px",
          borderRadius: "50%",
          backgroundColor: "#2563eb",
          color: "#ffffff",
          border: "none",
          boxShadow: "0 6px 18px rgba(37, 99, 235, 0.4)",
          fontSize: "24px",
          cursor: "pointer",
          zIndex: 1000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isOpen ? "✕" : "💬"}
      </button>
    </>
  );
}