import re
from typing import Optional

US_STATES = [
    ("AL", "Alabama"),
    ("AK", "Alaska"),
    ("AZ", "Arizona"),
    ("AR", "Arkansas"),
    ("CA", "California"),
    ("CO", "Colorado"),
    ("CT", "Connecticut"),
    ("DE", "Delaware"),
    ("DC", "District of Columbia"),
    ("FL", "Florida"),
    ("GA", "Georgia"),
    ("HI", "Hawaii"),
    ("ID", "Idaho"),
    ("IL", "Illinois"),
    ("IN", "Indiana"),
    ("IA", "Iowa"),
    ("KS", "Kansas"),
    ("KY", "Kentucky"),
    ("LA", "Louisiana"),
    ("ME", "Maine"),
    ("MD", "Maryland"),
    ("MA", "Massachusetts"),
    ("MI", "Michigan"),
    ("MN", "Minnesota"),
    ("MS", "Mississippi"),
    ("MO", "Missouri"),
    ("MT", "Montana"),
    ("NE", "Nebraska"),
    ("NV", "Nevada"),
    ("NH", "New Hampshire"),
    ("NJ", "New Jersey"),
    ("NM", "New Mexico"),
    ("NY", "New York"),
    ("NC", "North Carolina"),
    ("ND", "North Dakota"),
    ("OH", "Ohio"),
    ("OK", "Oklahoma"),
    ("OR", "Oregon"),
    ("PA", "Pennsylvania"),
    ("RI", "Rhode Island"),
    ("SC", "South Carolina"),
    ("SD", "South Dakota"),
    ("TN", "Tennessee"),
    ("TX", "Texas"),
    ("UT", "Utah"),
    ("VT", "Vermont"),
    ("VA", "Virginia"),
    ("WA", "Washington"),
    ("WV", "West Virginia"),
    ("WI", "Wisconsin"),
    ("WY", "Wyoming"),
]

US_STATE_CODES = {code for code, _ in US_STATES}

US_TIMEZONES = {
    "ET": "America/New_York",
    "CT": "America/Chicago",
    "MT": "America/Denver",
    "PT": "America/Los_Angeles",
    "AKT": "America/Anchorage",
    "HST": "Pacific/Honolulu",
}

CONTROLLED_SUBSTANCE_KEYWORDS = {
    "adderall",
    "amphetamine",
    "dextroamphetamine",
    "lisdexamfetamine",
    "vyvanse",
    "methylphenidate",
    "ritalin",
    "concerta",
    "oxycodone",
    "oxycontin",
    "percocet",
    "hydrocodone",
    "vicodin",
    "norco",
    "morphine",
    "fentanyl",
    "hydromorphone",
    "dilaudid",
    "codeine",
    "tramadol",
    "buprenorphine",
    "suboxone",
    "methadone",
    "alprazolam",
    "xanax",
    "lorazepam",
    "ativan",
    "clonazepam",
    "klonopin",
    "diazepam",
    "valium",
    "zolpidem",
    "ambien",
    "eszopiclone",
    "lunesta",
    "pregabalin",
    "lyrica",
    "modafinil",
    "provigil",
    "testosterone",
    "ketamine",
    "phenobarbital",
}

_PHONE_STRIP_RE = re.compile(r"[\s\-().]+")
_US_PHONE_10_RE = re.compile(r"^[2-9]\d{9}$")
_US_ZIP_RE = re.compile(r"^\d{5}(?:-\d{4})?$")
_NPI_RE = re.compile(r"^\d{10}$")


def is_valid_us_state(code: Optional[str]) -> bool:
    return bool(code and code.strip().upper() in US_STATE_CODES)


def normalize_us_phone(raw: Optional[str]) -> Optional[str]:
    """Validate and normalize US phone numbers to E.164 (+1XXXXXXXXXX)."""
    if not raw or not isinstance(raw, str):
        return None
    cleaned = _PHONE_STRIP_RE.sub("", raw.strip())
    if cleaned.startswith("+1"):
        digits = cleaned[2:]
    elif cleaned.startswith("1") and len(cleaned) == 11:
        digits = cleaned[1:]
    elif not cleaned.startswith("+") and len(cleaned) == 10:
        digits = cleaned
    else:
        return None

    if _US_PHONE_10_RE.match(digits):
        return f"+1{digits}"
    return None


def validate_us_zip(raw: Optional[str]) -> Optional[str]:
    if not raw or not isinstance(raw, str):
        return None
    cleaned = raw.strip()
    if _US_ZIP_RE.match(cleaned):
        return cleaned[:5]
    return None


def validate_npi(raw: Optional[str]) -> Optional[str]:
    if not raw or not isinstance(raw, str):
        return None
    digits = re.sub(r"\D", "", raw.strip())
    if _NPI_RE.match(digits):
        return digits
    return None


def validate_strong_password(password: str) -> Optional[str]:
    """Return error message if password violates HIPAA-aligned complexity rules, else None."""
    if not password or len(password) < 12:
        return "Password must be at least 12 characters long."
    if not re.search(r"[A-Z]", password):
        return "Password must contain at least one uppercase letter."
    if not re.search(r"[a-z]", password):
        return "Password must contain at least one lowercase letter."
    if not re.search(r"\d", password):
        return "Password must contain at least one number."
    if not re.search(r"[^A-Za-z0-9]", password):
        return "Password must contain at least one special character."
    return None


def is_controlled_medication(drug_name: Optional[str]) -> bool:
    if not drug_name:
        return False
    lower = drug_name.strip().lower()
    return any(keyword in lower for keyword in CONTROLLED_SUBSTANCE_KEYWORDS)
