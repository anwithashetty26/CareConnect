from datetime import datetime
import json
import math
from pathlib import Path
from typing import Optional
from urllib.parse import quote_plus

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="CareConnect Navigation API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_FILE = Path(__file__).parent / "facilities.json"
APPOINTMENTS_FILE = Path(__file__).parent / "appointments.json"

DEFAULT_LAT = 12.952
DEFAULT_LNG = 74.928

PLACE_COORDS = {
    "badagayedapadavu": (12.952, 74.928),
    "kaikamba": (12.9362, 74.9367),
    "vamanjoor": (12.9125, 74.8965),
    "moodbidri": (13.0685, 74.9936),
    "kankanady": (12.8754, 74.8568),
    "mangaluru": (12.8698, 74.8431),
    "mangalore": (12.8698, 74.8431),
    "dakshina kannada": (12.8698, 74.8431),
    "bengaluru": (12.9716, 77.5946),
    "bangalore": (12.9716, 77.5946),
    "mysuru": (12.2958, 76.6394),
    "mysore": (12.2958, 76.6394),
    "hubballi": (15.3647, 75.124),
    "hubli": (15.3647, 75.124),
    "dharwad": (15.4589, 75.0078),
    "belagavi": (15.8497, 74.4977),
    "belgaum": (15.8497, 74.4977),
    "shivamogga": (13.9299, 75.5681),
    "shimoga": (13.9299, 75.5681),
    "udupi": (13.3409, 74.7421),
    "karnataka": (12.9716, 77.5946),
}

EMERGENCY_KEYWORDS = [
    # English
    "chest pain",
    "severe chest",
    "can't breathe",
    "cant breathe",
    "difficulty breathing",
    "shortness of breath",
    "heavy bleeding",
    "unconscious",
    "fainted",
    "stroke",
    "seizure",
    "fits",
    "severe burn",
    "poison",
    "emergency",
    # Kannada
    "ಎದೆ ನೋವು",
    "ಉಸಿರಾಟದ ತೊಂದರೆ",
    "ತೀವ್ರ ರಕ್ತಸ್ರಾವ",
    "ಪ್ರಜ್ಞೆ ತಪ್ಪುವುದು",
    "ತುರ್ತು",
    # Hindi
    "सीने में दर्द",
    "सांस लेने में तकलीफ",
    "बहुत खून बहना",
    "बेहोश",
    "आपातकाल",
    "इमरजेंसी",
]


class NavigationPrepareRequest(BaseModel):
    place: Optional[str] = Field("")
    area: Optional[str] = Field("")
    lang: str = Field("en")
    concern: str = Field("")
    radius_km: float = Field(150.0, gt=0, le=1000)
    open_now_only: bool = Field(False)


class AppointmentCreateRequest(BaseModel):
    patient_name: str = Field(..., min_length=1)
    facility_id: Optional[str] = Field(None)
    hospital: str = Field(..., min_length=1)
    doctor: str = Field(..., min_length=1)
    date: str = Field(..., min_length=1)
    time: str = Field(..., min_length=1)
    lang: str = Field("en")


def resolve_place_query(
    place: Optional[str] = None, area: Optional[str] = None
) -> tuple[str, float, float]:
    raw_place = (place or area or "").strip()
    lowered = raw_place.lower()
    if lowered in PLACE_COORDS:
        lat, lng = PLACE_COORDS[lowered]
        return raw_place, lat, lng
    for key, coords in PLACE_COORDS.items():
        if key in lowered or (lowered and lowered in key):
            return raw_place, coords[0], coords[1]
    return raw_place, DEFAULT_LAT, DEFAULT_LNG


def matches_place(facility: dict, place_query: str) -> bool:
    q = place_query.strip().lower()
    if not q or q == "karnataka" or q == "all":
        return True
    i18n_values = []
    for lang_obj in facility.get("i18n", {}).values():
        i18n_values.extend(str(v).lower() for v in lang_obj.values())

    searchable_fields = [
        facility.get("name", "").lower(),
        facility.get("address", "").lower(),
        facility.get("facility_type", "").lower(),
        " ".join(facility.get("services", [])).lower(),
        " ".join(i18n_values),
    ]
    return any(q in field for field in searchable_fields)


def load_facilities() -> list[dict]:
    with open(DATA_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def load_appointments() -> list[dict]:
    if not APPOINTMENTS_FILE.exists():
        return []
    with open(APPOINTMENTS_FILE, "r", encoding="utf-8") as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            return []


def save_appointments(items: list[dict]) -> None:
    with open(APPOINTMENTS_FILE, "w", encoding="utf-8") as f:
        json.dump(items, f, indent=2, ensure_ascii=False)


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    earth_radius_km = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lon / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(earth_radius_km * c, 2)


def get_open_status(facility: dict, now: Optional[datetime] = None) -> dict:
    if facility.get("is_24x7"):
        return {
            "is_open_now": True,
            "status_label": "Open 24x7",
        }

    current = now or datetime.now()
    current_hour = current.hour + (current.minute / 60.0)
    open_hour = float(facility.get("open_hour", 9))
    close_hour = float(facility.get("close_hour", 17))

    is_open = open_hour <= current_hour < close_hour
    return {
        "is_open_now": is_open,
        "status_label": "Open now"
        if is_open
        else f"Closed now ({facility.get('hours', 'Check timings')})",
    }


def detect_urgency(concern_text: str) -> tuple[str, list[str]]:
    text_lower = concern_text.lower().strip()
    matched = [kw for kw in EMERGENCY_KEYWORDS if kw in text_lower]
    if matched:
        return "emergency", matched
    return "routine", []


def build_prep_checklist(lang: str, urgency_level: str) -> dict:
    if urgency_level == "emergency":
        if lang == "kn":
            return {
                "guidance": "ತುರ್ತು ಲಕ್ಷಣಗಳ ಸಾಧ್ಯತೆ ಕಂಡುಬಂದಿದೆ. ತಕ್ಷಣ 24x7 ತುರ್ತು ಸೇವೆ ಇರುವ ಆಸ್ಪತ್ರೆಗೆ ತೆರಳಿ ಅಥವಾ 108 / ತುರ್ತು ಸಹಾಯವಾಣಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.",
                "documents_to_carry": ["ಗುರುತಿನ ಚೀಟಿ", "ಹಳೆಯ ವೈದ್ಯಕೀಯ ವರದಿಗಳು ಅಥವಾ ಮಾತ್ರೆ ಪಟ್ಟಿ"],
                "prep_notes": [
                    "ಸಮಯ ವ್ಯರ್ಥ ಮಾಡದೆ ಹತ್ತಿರದ ತುರ್ತು ವಿಭಾಗಕ್ಕೆ ಹೋಗಿ",
                    "ರೋಗಿಗೆ ಇರುವ ಅಲರ್ಜಿ ಅಥವಾ ಪ್ರಸ್ತುತ ತೆಗೆದುಕೊಳ್ಳುತ್ತಿರುವ ಔಷಧಿಗಳನ್ನು ಸಿಬ್ಬಂದಿಗೆ ತಿಳಿಸಿ",
                ],
                "questions_for_doctor": [
                    "ಈಗ ಮೊದಲು ಮಾಡಬೇಕಾದ ತುರ್ತು ಕ್ರಮ ಯಾವುದು?",
                    "ಮುಂದಿನ 24 ಗಂಟೆಗಳಲ್ಲಿ ಯಾವ ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದರೆ ತಕ್ಷಣ ಗಮನಿಸಬೇಕು?",
                ],
            }
        if lang == "hi":
            return {
                "guidance": "संभावित आपातकालीन संकेत दिखे हैं। तुरंत 24x7 आपातकालीन सुविधा वाले अस्पताल जाएं या 108 / आपातकालीन सहायता से संपर्क करें।",
                "documents_to_carry": ["पहचान पत्र", "पुरानी मेडिकल रिपोर्ट या दवाइयों की सूची"],
                "prep_notes": [
                    "समय न गंवाएं और नजदीकी आपातकालीन/कैजुअल्टी विभाग में जाएं",
                    "यदि कोई एलर्जी या चल रही दवा है तो स्टाफ को तुरंत बताएं",
                ],
                "questions_for_doctor": [
                    "अभी सबसे जरूरी शुरुआती कदम क्या है?",
                    "अगले 24 घंटों में किन संकेतों पर तुरंत ध्यान देना चाहिए?",
                ],
            }
        return {
            "guidance": "Potential urgent signs noted. Go to a 24x7 emergency-ready hospital immediately or call emergency services (108).",
            "documents_to_carry": ["ID card", "Recent prescriptions or medical records"],
            "prep_notes": [
                "Do not delay—head straight to the nearest emergency/casualty unit",
                "Inform staff right away about allergies or current medications",
            ],
            "questions_for_doctor": [
                "What is the immediate priority right now?",
                "What warning signs over the next 24 hours require urgent reassessment?",
            ],
        }

    if lang == "kn":
        return {
            "guidance": "ಸಾಮಾನ್ಯ ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಮಾರ್ಗದರ್ಶನಕ್ಕಾಗಿ ಹತ್ತಿರದ PHC, CHC ಅಥವಾ ಆಸ್ಪತ್ರೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.",
            "documents_to_carry": ["ಗುರುತಿನ ಚೀಟಿ", "ಹಳೆಯ ಚೀಟಿಗಳು / ವರದಿಗಳು", "ABHA / ಆರೋಗ್ಯ ಕಾರ್ಡ್ (ಇದ್ದರೆ)"],
            "prep_notes": [
                "ಲಕ್ಷಣಗಳು ಯಾವಾಗ ಪ್ರಾರಂಭವಾದವು ಎಂಬುದನ್ನು ಬರೆದಿಟ್ಟುಕೊಳ್ಳಿ",
                "ಈಗಾಗಲೇ ತೆಗೆದುಕೊಂಡ ಮಾತ್ರೆಗಳ ವಿವರ ತನ್ನಿ",
            ],
            "questions_for_doctor": [
                "ಈ ಲಕ್ಷಣಗಳಿಗೆ ಪ್ರಾಥಮಿಕವಾಗಿ ಏನು ಮಾಡಬೇಕು?",
                "ಯಾವ ಲಕ್ಷಣಗಳು ಹೆಚ್ಚಾದರೆ ಮತ್ತೆ ಬಂದು ತೋರಿಸಬೇಕು?",
            ],
        }
    if lang == "hi":
        return {
            "guidance": "सामान्य प्राथमिक देखभाल मार्गदर्शन के लिए नजदीकी PHC, CHC या अस्पताल चुनें।",
            "documents_to_carry": ["पहचान पत्र", "पुराने पर्चे / रिपोर्ट", "ABHA या हेल्थ कार्ड (यदि हो)"],
            "prep_notes": [
                "लक्षण कब शुरू हुए, उसका समय और दिन नोट कर लें",
                "पहले से ली जा रही दवाइयों की जानकारी साथ रखें",
            ],
            "questions_for_doctor": [
                "इस स्थिति के लिए शुरुआती देखभाल में क्या ध्यान रखना चाहिए?",
                "किन लक्षणों के बढ़ने पर दोबारा तुरंत दिखाना चाहिए?",
            ],
        }
    return {
        "guidance": "For general primary-care navigation, review nearby PHCs, CHCs, or hospitals below and prepare your visit details.",
        "documents_to_carry": ["ID card", "Past prescriptions or test reports", "ABHA / Health card if available"],
        "prep_notes": [
            "Note when symptoms started and how they have changed",
            "Keep a list of any medicines or remedies already taken",
        ],
        "questions_for_doctor": [
            "What general care steps should I follow for this visit?",
            "Which changes in symptoms mean I should return sooner?",
        ],
    }


def build_maps_url(
    dest_lat: float,
    dest_lng: float,
    origin_lat: Optional[float] = None,
    origin_lng: Optional[float] = None,
    place_name: Optional[str] = None,
    address: Optional[str] = None,
) -> str:
    query_parts = [p.strip() for p in (place_name, address) if p and p.strip()]
    destination = ", ".join(query_parts) if query_parts else f"{dest_lat},{dest_lng}"
    if origin_lat is not None and origin_lng is not None:
        origin = quote_plus(f"{origin_lat},{origin_lng}")
        return f"https://www.google.com/maps/dir/?api=1&origin={origin}&destination={quote_plus(destination)}"
    return f"https://www.google.com/maps/search/?api=1&query={quote_plus(destination)}"


def localize_facility(facility: dict, lang: str) -> dict:
    i18n_data = facility.get("i18n", {}).get(lang, {})
    return {
        "id": facility["id"],
        "name": i18n_data.get("name", facility["name"]),
        "name_en": facility["name"],
        "facility_type": facility["facility_type"],
        "address": facility["address"],
        "phone": facility["phone"],
        "hours": facility["hours"],
        "open_status": get_open_status(facility),
        "is_24x7": facility["is_24x7"],
        "urgent_care_ready": facility["urgent_care_ready"],
        "services": facility["services"],
        "documents_to_carry": facility["documents_to_carry"],
        "prep_notes": facility["prep_notes"],
        "prep_hint": i18n_data.get(
            "prep_hint", facility["prep_notes"][0] if facility["prep_notes"] else ""
        ),
        "disclaimer": "Care navigation & preparation guidance only—not a medical diagnosis.",
    }


@app.get("/")
def root():
    return {
        "status": "ok",
        "project": "CareConnect",
        "supported_languages": ["en", "kn", "hi"],
        "message": "Backend is running",
    }


@app.get("/api/facilities")
def list_facilities(lang: str = Query("en")):
    facilities = load_facilities()
    localized_list = [localize_facility(item, lang) for item in facilities]
    return {
        "count": len(localized_list),
        "facilities": localized_list,
    }


@app.get("/api/facilities/nearby")
def get_nearby_facilities(
    place: Optional[str] = Query(""),
    area: Optional[str] = Query(""),
    lang: str = Query("en"),
    facility_type: Optional[str] = Query(None),
    urgent_only: bool = Query(False),
    open_now_only: bool = Query(False),
):
    place_query, origin_lat, origin_lng = resolve_place_query(place, area)
    facilities = load_facilities()

    matched_list = [item for item in facilities if matches_place(item, place_query)]
    pool = matched_list if matched_list else facilities

    results = []
    for item in pool:
        if facility_type and item["facility_type"].lower() != facility_type.lower():
            continue
        if urgent_only and not item["urgent_care_ready"]:
            continue

        localized = localize_facility(item, lang)
        if open_now_only and not localized["open_status"]["is_open_now"]:
            continue

        dist = haversine_km(origin_lat, origin_lng, item["latitude"], item["longitude"])
        localized["distance_km"] = dist
        localized["maps_url"] = build_maps_url(
            item["latitude"],
            item["longitude"],
            origin_lat,
            origin_lng,
            place_name=item["name"],
            address=item["address"],
        )
        results.append(localized)

    results.sort(key=lambda x: x["distance_km"])
    return {
        "place": place_query or "Karnataka",
        "matched_exact_place": bool(matched_list),
        "count": len(results),
        "facilities": results,
    }


@app.post("/api/navigation/prepare")
def prepare_navigation(payload: NavigationPrepareRequest):
    place_query, origin_lat, origin_lng = resolve_place_query(payload.place, payload.area)
    facilities = load_facilities()
    urgency_level, matched_signals = detect_urgency(payload.concern)
    checklist = build_prep_checklist(payload.lang, urgency_level)

    matched_list = [item for item in facilities if matches_place(item, place_query)]
    pool = matched_list if matched_list else facilities

    candidates = []
    for item in pool:
        localized = localize_facility(item, payload.lang)
        if payload.open_now_only and not localized["open_status"]["is_open_now"]:
            continue

        dist = haversine_km(origin_lat, origin_lng, item["latitude"], item["longitude"])
        localized["distance_km"] = dist
        localized["maps_url"] = build_maps_url(
            item["latitude"],
            item["longitude"],
            origin_lat,
            origin_lng,
            place_name=item["name"],
            address=item["address"],
        )
        candidates.append(localized)

    if urgency_level == "emergency":
        candidates.sort(
            key=lambda x: (
                0 if x["urgent_care_ready"] else 1,
                0 if x["is_24x7"] else 1,
                x["distance_km"],
            )
        )
    else:
        candidates.sort(key=lambda x: x["distance_km"])

    return {
        "place": place_query or "Karnataka",
        "matched_exact_place": bool(matched_list),
        "urgency_level": urgency_level,
        "matched_urgency_signals": matched_signals,
        "recommended_facilities": candidates,
        "preparation": checklist,
        "disclaimer": "Care navigation & preparation guidance only—this does not diagnose medical conditions.",
    }


@app.get("/api/appointments")
def list_appointments():
    return {"appointments": load_appointments()}


@app.post("/api/appointments")
def create_appointment(payload: AppointmentCreateRequest):
    facilities = load_facilities()
    matched = None
    for item in facilities:
        if (payload.facility_id and item["id"] == payload.facility_id) or (
            item["name"].lower() == payload.hospital.strip().lower()
        ):
            matched = item
            break

    maps_url = (
        build_maps_url(
            matched["latitude"],
            matched["longitude"],
            place_name=matched["name"],
            address=matched["address"],
        )
        if matched
        else f"https://www.google.com/maps/search/?api=1&query={quote_plus(payload.hospital)}"
    )
    localized = localize_facility(matched, payload.lang) if matched else None

    booking = {
        "booking_id": f"CC{int(datetime.now().timestamp() * 1000)}",
        "patient_name": payload.patient_name.strip(),
        "facility_id": matched["id"] if matched else None,
        "hospital": localized["name"] if localized else payload.hospital.strip(),
        "doctor": payload.doctor.strip(),
        "date": payload.date,
        "time": payload.time,
        "address": localized["address"] if localized else "",
        "phone": localized["phone"] if localized else "",
        "maps_url": maps_url,
        "documents_to_carry": (
            localized["documents_to_carry"]
            if localized
            else ["ID card", "Past prescriptions or medical reports"]
        ),
        "prep_hint": (
            localized["prep_hint"]
            if localized
            else "Arrive 10–15 minutes early and carry previous prescriptions."
        ),
    }

    existing = load_appointments()
    existing.append(booking)
    save_appointments(existing)
    return booking


@app.get("/api/facilities/{facility_id}")
def get_facility_details(
    facility_id: str,
    lang: str = Query("en"),
    place: Optional[str] = Query(""),
):
    place_query, origin_lat, origin_lng = resolve_place_query(place, None)
    facilities = load_facilities()
    for item in facilities:
        if item["id"] == facility_id:
            localized = localize_facility(item, lang)
            localized["distance_km"] = haversine_km(
                origin_lat, origin_lng, item["latitude"], item["longitude"]
            )
            localized["navigation"] = {
                "address": item["address"],
                "maps_url": build_maps_url(
                    item["latitude"],
                    item["longitude"],
                    origin_lat,
                    origin_lng,
                    place_name=item["name"],
                    address=item["address"],
                ),
            }
            return localized

    raise HTTPException(status_code=404, detail="Facility not found")


@app.get("/api/facilities/{facility_id}/prep-card")
def get_visit_prep_card(
    facility_id: str,
    lang: str = Query("en"),
    place: Optional[str] = Query(""),
    concern: Optional[str] = Query(""),
):
    place_query, origin_lat, origin_lng = resolve_place_query(place, None)
    facilities = load_facilities()
    urgency_level, _ = detect_urgency(concern or "")
    for item in facilities:
        if item["id"] == facility_id:
            localized = localize_facility(item, lang)
            maps_url = build_maps_url(
                item["latitude"],
                item["longitude"],
                origin_lat,
                origin_lng,
                place_name=item["name"],
                address=item["address"],
            )
            docs_joined = ", ".join(localized["documents_to_carry"])
            share_text = (
                f"CareConnect Visit Prep Card\n"
                f"Facility: {localized['name']} ({localized['facility_type']})\n"
                f"Status: {localized['open_status']['status_label']}\n"
                f"Address: {localized['address']}\n"
                f"Phone: {localized['phone']}\n"
                f"Carry: {docs_joined}\n"
                f"Tip: {localized['prep_hint']}\n"
                f"Maps: {maps_url}\n"
                f"Note: {localized['disclaimer']}"
            )
            return {
                "facility_id": facility_id,
                "lang": lang,
                "place": place_query or "Karnataka",
                "urgency_level": urgency_level,
                "facility_name": localized["name"],
                "open_status": localized["open_status"],
                "documents_to_carry": localized["documents_to_carry"],
                "prep_hint": localized["prep_hint"],
                "maps_url": maps_url,
                "shareable_text": share_text,
            }

    raise HTTPException(status_code=404, detail="Facility not found")