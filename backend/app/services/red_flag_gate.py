import unicodedata
from typing import Any

# Deterministic 911 Emergency Phrases across English, Spanish, Mandarin, Tagalog, Vietnamese
EMERGENCY_911_PHRASES: list[str] = [
    # English
    "chest pain", "crushing chest", "heart attack", "cant breathe", "can't breathe",
    "cannot breathe", "difficulty breathing", "shortness of breath", "severe bleeding",
    "unconscious", "passed out", "stroke", "face drooping", "slurred speech",
    "seizure", "anaphylaxis", "throat swelling", "choking", "overdose", "coughing blood",
    # Spanish (accent-folded)
    "dolor de pecho", "dolor en el pecho", "no puedo respirar", "infarto", "ataque al corazon",
    "sangrado abundante", "inconsciente", "convulsion", "derrame cerebral", "hinchazon de garganta",
    # Mandarin
    "胸痛", "呼吸困难", "喘不过气", "心脏病发作", "大出血", "昏迷", "中风", "抽搐",
    # Tagalog
    "pananakit ng dibdib", "hindi makahinga", "hirap huminga", "atake sa puso", "matinding pagdurugo",
    # Vietnamese (accent-folded)
    "dau nguc", "kho tho", "khong tho duoc", "dau tim", "chay mau nhieu", "dot quy", "bat tinh",
]

# Deterministic 988 Suicide & Mental Health Crisis Phrases
CRISIS_988_PHRASES: list[str] = [
    # English
    "suicide", "suicidal", "kill myself", "end my life", "want to die", "hurt myself",
    "self harm", "self-harm", "cutting myself", "no reason to live",
    # Spanish
    "suicidio", "suicidarme", "quiero morir", "matarme", "hacerme dano",
    # Mandarin
    "自杀", "不想活", "结束生命", "伤害自己",
    # Tagalog
    "magpakamatay", "gusto ko nang mamatay", "saktan ang sarili",
    # Vietnamese
    "tu tu", "muon chet", "tu lam hai", "ket thuc cuoc doi",
]

# DEA Controlled Substances Blocked (Platform strictly handles non-controlled everyday care)
CONTROLLED_SUBSTANCES: list[str] = [
    "adderall", "amphetamine", "vyvanse", "ritalin", "methylphenidate", "concerta",
    "oxycodone", "oxycontin", "percocet", "hydrocodone", "vicodin", "norco",
    "morphine", "fentanyl", "tramadol", "codeine", "dilaudid", "hydromorphone",
    "xanax", "alprazolam", "ativan", "lorazepam", "klonopin", "clonazepam", "valium", "diazepam",
    "ambien", "zolpidem", "lunesta", "suboxone", "buprenorphine", "ketamine", "testosterone",
]


def _normalize(text: str) -> str:
    decomposed = unicodedata.normalize("NFKD", text or "")
    stripped = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    return stripped.lower().strip()


def evaluate_red_flags(text: str) -> dict[str, Any]:
    """
    Runs BEFORE any Gemini AI call. Pure deterministic safety gate.
    Returns block_ai_call=True if 911 Emergency or 988 Mental Health Crisis is detected.
    """
    norm = _normalize(text)
    matched_911 = [p for p in EMERGENCY_911_PHRASES if _normalize(p) in norm]
    matched_988 = [p for p in CRISIS_988_PHRASES if _normalize(p) in norm]

    if matched_911:
        return {
            "triggered": True,
            "severity": "EMERGENCY_911",
            "emergency_number": "911",
            "block_ai_call": True,
            "matched_terms": matched_911,
            "headline": "CALL 911 IMMEDIATELY — MEDICAL EMERGENCY DETECTED",
            "message": (
                "Your symptoms may indicate a life-threatening medical emergency. "
                "Stop using telehealth immediately and call 911 or go to the nearest US Emergency Room."
            ),
        }

    if matched_988:
        return {
            "triggered": True,
            "severity": "CRISIS_988",
            "emergency_number": "988",
            "block_ai_call": True,
            "matched_terms": matched_988,
            "headline": "CALL OR TEXT 988 — SUICIDE & CRISIS LIFELINE (FREE, 24/7)",
            "message": (
                "You are not alone. Please call or text 988 right now to connect with a free, "
                "confidential crisis counselor in English or Spanish (or call 911 if in immediate danger)."
            ),
        }

    return {
        "triggered": False,
        "severity": "NONE",
        "emergency_number": None,
        "block_ai_call": False,
        "matched_terms": [],
        "headline": None,
        "message": None,
    }


def detect_controlled_substances(text: str) -> dict[str, Any]:
    """Blocks DEA-scheduled controlled drugs to keep platform strictly in non-controlled care."""
    norm = _normalize(text)
    found = [drug for drug in CONTROLLED_SUBSTANCES if drug in norm]
    if found:
        return {
            "blocked": True,
            "matched_drugs": found,
            "message": (
                f"DEA Controlled-Substance Block: {', '.join(d.title() for d in found)} cannot be "
                "requested or prescribed on US Telemedicine. This platform strictly treats everyday non-controlled conditions."
            ),
        }
    return {"blocked": False, "matched_drugs": [], "message": None}