from typing import Any

# Cross-reactivity allergy map: allergy keyword -> list of contraindicated drug keywords
ALLERGY_CLASS_MAP: dict[str, list[str]] = {
    "penicillin": ["amoxicillin", "augmentin", "ampicillin", "penicillin", "piperacillin"],
    "sulfa": ["bactrim", "sulfamethoxazole", "trimethoprim-sulfamethoxazole", "septra", "sulfasalazine"],
    "nsaid": ["ibuprofen", "naproxen", "advil", "motrin", "aleve", "meloxicam", "ketorolac"],
    "aspirin": ["aspirin", "ibuprofen", "naproxen"],
    "cephalosporin": ["cephalexin", "keflex", "cefdinir", "ceftriaxone", "cefuroxime"],
    "macrolide": ["azithromycin", "zithromax", "clarithromycin", "erythromycin"],
    "fluoroquinolone": ["ciprofloxacin", "levofloxacin", "moxifloxacin"],
}

# Common outpatient drug-drug interaction pairs: (proposed_keyword, current_med_keyword, clinical_warning)
INTERACTION_RULES: list[tuple[str, str, str]] = [
    ("ibuprofen", "lisinopril", "NSAID + ACE Inhibitor (Lisinopril): risk of reduced antihypertensive effect and acute kidney injury."),
    ("naproxen", "lisinopril", "NSAID + ACE Inhibitor (Lisinopril): increased renal stress and blood pressure elevation."),
    ("ibuprofen", "warfarin", "NSAID + Warfarin: high risk of gastrointestinal bleeding."),
    ("fluconazole", "atorvastatin", "Fluconazole + Statin: elevated statin levels and myopathy risk."),
    ("fluconazole", "simvastatin", "Fluconazole + Simvastatin: contraindicated CYP3A4 interaction."),
    ("ciprofloxacin", "tizanidine", "Ciprofloxacin + Tizanidine: severe hypotension/sedation risk."),
    ("bactrim", "lisinopril", "TMP-SMX (Bactrim) + Lisinopril: heightened risk of hyperkalemia."),
    ("azithromycin", "amiodarone", "Azithromycin + Amiodarone: QT-prolongation arrhythmia risk."),
]

# Brand -> Lower-Cost Generic Cost-Saver Table (US Cash-Pay / Walmart / Cost Plus Drugs)
GENERIC_COST_SAVERS: dict[str, tuple[str, str]] = {
    "augmentin": ("Amoxicillin-Clavulanate", "Generic available (~$11-$18 vs ~$85+ brand at US retail pharmacies)."),
    "zithromax": ("Azithromycin", "Generic Z-Pak available (~$9-$15 vs ~$70+ brand)."),
    "macrobid": ("Nitrofurantoin Monohydrate", "Generic available (~$12-$19 vs ~$95+ brand)."),
    "diflucan": ("Fluconazole", "Generic single-dose available (~$6-$12 vs ~$55+ brand)."),
    "zyrtec": ("Cetirizine", "Generic OTC available (~$8 vs ~$32 brand)."),
    "flonase": ("Fluticasone Propionate Nasal Spray", "Generic available (~$10 vs ~$28 brand)."),
    "keflex": ("Cephalexin", "Generic available (~$9-$14 vs ~$68+ brand)."),
    "valtrex": ("Valacyclovir", "Generic available (~$14-$22 vs ~$180+ brand)."),
    "bactrim": ("Sulfamethoxazole-Trimethoprim", "Generic available (~$8-$12 vs ~$45+ brand)."),
    "motrin": ("Ibuprofen", "Generic available (~$5 vs ~$18 brand)."),
}


def run_prescription_safety_checks(
    *,
    medication_name: str,
    patient_allergies: str,
    current_medications: str,
) -> dict[str, Any]:
    med_low = (medication_name or "").lower()
    allergy_low = (patient_allergies or "").lower()
    current_low = (current_medications or "").lower()

    allergy_alerts: list[str] = []
    for allergy_key, risky_drugs in ALLERGY_CLASS_MAP.items():
        if allergy_key in allergy_low:
            for drug in risky_drugs:
                if drug in med_low:
                    allergy_alerts.append(
                        f"SEVERE ALLERGY CONFLICT: Patient reports '{allergy_key.title()}' allergy — "
                        f"proposed medication '{medication_name}' belongs to a cross-reactive drug class."
                    )
                    break

    # Also catch direct string match if patient listed exact drug name as allergy
    if not allergy_alerts and allergy_low and allergy_low not in ("none", "none reported", "nkda"):
        for token in [t.strip() for t in allergy_low.replace(";", ",").split(",") if len(t.strip()) >= 4]:
            if token in med_low:
                allergy_alerts.append(
                    f"DIRECT ALLERGY MATCH: Proposed medication '{medication_name}' directly matches reported allergy '{token}'."
                )

    interaction_alerts: list[str] = []
    for prop_kw, cur_kw, warning in INTERACTION_RULES:
        if prop_kw in med_low and cur_kw in current_low:
            interaction_alerts.append(warning)

    generic_name = None
    generic_alert = None
    for brand_kw, (gen_name, savings_msg) in GENERIC_COST_SAVERS.items():
        if brand_kw in med_low:
            generic_name = gen_name
            generic_alert = f"Lower-Cost Generic Available ({gen_name}): {savings_msg}"
            break

    return {
        "allergy_alert_triggered": len(allergy_alerts) > 0,
        "allergy_alert_details": " | ".join(allergy_alerts) if allergy_alerts else None,
        "interaction_alert_triggered": len(interaction_alerts) > 0,
        "interaction_alert_details": " | ".join(interaction_alerts) if interaction_alerts else None,
        "suggested_generic_name": generic_name,
        "generic_cost_saver_alert": generic_alert,
    }