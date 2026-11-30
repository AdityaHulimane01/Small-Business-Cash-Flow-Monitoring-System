from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from typing import Dict, Any, List
import shutil
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from models import Party, EntityAlias, Invoice, Bill, Payment, InvoiceAuditLog
from services.etl import run_full_etl
from services.normalizer import resolve_or_create_party, clean_company_name
from rapidfuzz import fuzz

router = APIRouter(prefix="/api/pipeline", tags=["Data Engineering Pipeline"])

@router.post("/run-etl")
def trigger_etl_pipeline(db: Session = Depends(get_db)):
    """
    Triggers the automated data ingestion, fuzzy entity normalization,
    duplicate invoice detection, and payment reconciliation.
    """
    stats = run_full_etl(db)
    return {
        "status": "SUCCESS",
        "message": "ETL pipeline executed successfully",
        "statistics": stats
    }

@router.get("/normalization-stats")
def get_normalization_stats(db: Session = Depends(get_db)):
    """
    Returns data engineering metrics on entity resolution:
    - Number of canonical parties
    - Number of raw aliases resolved
    - Exact match vs Fuzzy match breakdown
    - Duplicate invoices caught
    """
    total_parties = db.query(Party).count()
    total_aliases = db.query(EntityAlias).count()
    exact_aliases = db.query(EntityAlias).filter(EntityAlias.match_method == "EXACT").count()
    fuzzy_aliases = db.query(EntityAlias).filter(EntityAlias.match_method == "FUZZY").count()
    manual_aliases = db.query(EntityAlias).filter(EntityAlias.match_method.in_(["MANUAL", "MANUAL_MERGE"])).count()
    duplicates_detected = db.query(Invoice).filter(Invoice.is_duplicate == True).count()

    aliases = db.query(EntityAlias).order_by(EntityAlias.created_at.desc()).limit(50).all()
    alias_list = []
    for a in aliases:
        alias_list.append({
            "raw_name": a.raw_name,
            "canonical_name": a.party.name if a.party else "Unknown",
            "confidence_score": a.confidence_score,
            "match_method": a.match_method,
            "source_file": a.source_file
        })

    return {
        "total_canonical_parties": total_parties,
        "total_aliases_mapped": total_aliases,
        "exact_matches": exact_aliases,
        "fuzzy_matches": fuzzy_aliases,
        "manual_resolutions": manual_aliases,
        "duplicate_invoices_isolated": duplicates_detected,
        "recent_resolutions": alias_list
    }

@router.post("/test-match")
def test_fuzzy_matching(query_name: str, threshold: float = 80.0, db: Session = Depends(get_db)):
    """
    Interactive test tool for demonstrations: Test how any raw input string
    resolves against canonical entities in the database.
    """
    cleaned_input = clean_company_name(query_name)
    existing_parties = db.query(Party).all()

    candidates = []
    for p in existing_parties:
        cleaned_canonical = clean_company_name(p.name)
        score_sort = fuzz.token_sort_ratio(cleaned_input.lower(), cleaned_canonical.lower())
        score_set = fuzz.token_set_ratio(cleaned_input.lower(), cleaned_canonical.lower())
        score = max(score_sort, score_set)
        candidates.append({
            "party_id": p.id,
            "canonical_name": p.name,
            "entity_type": p.entity_type,
            "score": round(score, 1),
            "is_match": score >= threshold
        })

    candidates.sort(key=lambda x: x["score"], reverse=True)
    best = candidates[0] if candidates else None

    return {
        "input_raw_name": query_name,
        "cleaned_name": cleaned_input,
        "threshold": threshold,
        "best_match": best,
        "all_candidates": candidates[:5]
    }
