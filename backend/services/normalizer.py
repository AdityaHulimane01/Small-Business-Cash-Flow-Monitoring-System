import re
from typing import Tuple, Optional
from rapidfuzz import fuzz
from sqlalchemy.orm import Session
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from models import Party, EntityAlias

# Common legal and corporate suffixes to normalize for comparison
LEGAL_SUFFIXES = [
    r'\binc\.?\b', r'\bcorp\.?\b', r'\bcorporation\b', r'\bllc\b', 
    r'\bltd\.?\b', r'\bco\.?\b', r'\bcompany\b', r'\bservices\b'
]

def clean_company_name(name: str) -> str:
    """
    Standardize company name by stripping special characters,
    excess whitespace, and common suffixes for clean fuzzy matching.
    """
    cleaned = name.strip()
    cleaned = re.sub(r'[\.,/#!$%\^&\*;:{}=\-_`~()]', ' ', cleaned)
    cleaned = re.sub(r'\s+', ' ', cleaned).strip()
    return cleaned

def resolve_or_create_party(
    db: Session, 
    raw_name: str, 
    entity_type: str = "CUSTOMER",
    source_file: str = "spreadsheet",
    threshold: float = 80.0
) -> Tuple[Party, float, str]:
    """
    Resolves a raw name from a spreadsheet against the canonical database:
    1. Checks if raw_name is already a known alias in entity_aliases.
    2. Checks if raw_name exactly matches a canonical Party.name.
    3. Performs fuzzy matching against all existing Party names using Token Set Ratio.
    4. If best match >= threshold, maps to existing Party and logs alias.
    5. Otherwise, creates a brand new canonical Party and records alias.
    
    Returns: (Party, confidence_score, match_method)
    """
    raw_name_clean = raw_name.strip()
    if not raw_name_clean:
        raise ValueError("Entity name cannot be empty")

    # Step 1: Check existing exact alias
    existing_alias = db.query(EntityAlias).filter(EntityAlias.raw_name == raw_name_clean).first()
    if existing_alias:
        return existing_alias.party, existing_alias.confidence_score, existing_alias.match_method

    # Step 2: Check exact canonical party name (case-insensitive)
    exact_party = db.query(Party).filter(Party.name.ilike(raw_name_clean)).first()
    if exact_party:
        # Create alias entry
        alias = EntityAlias(
            party_id=exact_party.id,
            raw_name=raw_name_clean,
            confidence_score=1.0,
            match_method="EXACT",
            source_file=source_file
        )
        db.add(alias)
        db.commit()
        return exact_party, 1.0, "EXACT"

    # Step 3: Fuzzy matching against all existing canonical parties of this type (or ALL)
    existing_parties = db.query(Party).all()
    best_score = 0.0
    best_party: Optional[Party] = None

    cleaned_input = clean_company_name(raw_name_clean)

    for p in existing_parties:
        cleaned_canonical = clean_company_name(p.name)
        # Token sort ratio handles re-ordered words ("Retailers Starlight" vs "Starlight Retailers")
        # Token set ratio handles subsets ("Acme Corp" vs "Acme Corporation of America")
        score_sort = fuzz.token_sort_ratio(cleaned_input.lower(), cleaned_canonical.lower())
        score_set = fuzz.token_set_ratio(cleaned_input.lower(), cleaned_canonical.lower())
        combined_score = max(score_sort, score_set)

        if combined_score > best_score:
            best_score = combined_score
            best_party = p

    # Step 4: Evaluate fuzzy threshold
    if best_party and best_score >= threshold:
        confidence = round(best_score / 100.0, 2)
        alias = EntityAlias(
            party_id=best_party.id,
            raw_name=raw_name_clean,
            confidence_score=confidence,
            match_method="FUZZY",
            source_file=source_file
        )
        # Update entity type if needed (e.g. if party was CUSTOMER and now acts as VENDOR -> BOTH)
        if best_party.entity_type != entity_type and best_party.entity_type != "BOTH":
            best_party.entity_type = "BOTH"
            db.add(best_party)

        db.add(alias)
        db.commit()
        return best_party, confidence, "FUZZY"

    # Step 5: Below threshold -> Create new canonical Party
    new_party = Party(
        name=raw_name_clean,
        entity_type=entity_type,
        payment_terms_days=30
    )
    db.add(new_party)
    db.commit()
    db.refresh(new_party)

    alias = EntityAlias(
        party_id=new_party.id,
        raw_name=raw_name_clean,
        confidence_score=1.0,
        match_method="EXACT",
        source_file=source_file
    )
    db.add(alias)
    db.commit()

    return new_party, 1.0, "NEW_ENTITY"
