from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from models import Party, EntityAlias, Invoice, Bill
from schemas import PartyOut, PartyCreate, EntityAliasOut

router = APIRouter(prefix="/api/parties", tags=["Parties (Customers & Vendors)"])

@router.get("", response_model=List[PartyOut])
def list_parties(
    entity_type: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Party)
    if entity_type:
        query = query.filter(Party.entity_type == entity_type.upper())
    if search:
        query = query.filter(Party.name.ilike(f"%{search}%"))

    return query.order_by(Party.name.asc()).all()

@router.get("/{party_id}", response_model=PartyOut)
def get_party(party_id: int, db: Session = Depends(get_db)):
    party = db.query(Party).filter(Party.id == party_id).first()
    if not party:
        raise HTTPException(status_code=404, detail="Party not found")
    return party

@router.post("", response_model=PartyOut)
def create_party(payload: PartyCreate, db: Session = Depends(get_db)):
    existing = db.query(Party).filter(Party.name.ilike(payload.name.strip())).first()
    if existing:
        raise HTTPException(status_code=400, detail="A party with this canonical name already exists")

    party = Party(
        name=payload.name.strip(),
        entity_type=payload.entity_type.upper(),
        contact_email=payload.contact_email,
        contact_phone=payload.contact_phone,
        payment_terms_days=payload.payment_terms_days
    )
    db.add(party)
    db.commit()
    db.refresh(party)

    # Add canonical name as first alias
    alias = EntityAlias(
        party_id=party.id,
        raw_name=party.name,
        confidence_score=1.0,
        match_method="EXACT",
        source_file="MANUAL_ENTRY"
    )
    db.add(alias)
    db.commit()
    db.refresh(party)
    return party

@router.post("/{party_id}/merge/{target_party_id}")
def merge_parties(party_id: int, target_party_id: int, db: Session = Depends(get_db)):
    """
    Data Engineering resolution: Merges source party into target party.
    Re-points all invoices, bills, and aliases to the target canonical party.
    """
    if party_id == target_party_id:
        raise HTTPException(status_code=400, detail="Cannot merge a party into itself")

    source = db.query(Party).filter(Party.id == party_id).first()
    target = db.query(Party).filter(Party.id == target_party_id).first()

    if not source or not target:
        raise HTTPException(status_code=404, detail="Source or target party not found")

    # Re-link invoices
    db.query(Invoice).filter(Invoice.party_id == source.id).update({"party_id": target.id})
    # Re-link bills
    db.query(Bill).filter(Bill.party_id == source.id).update({"party_id": target.id})
    # Re-link aliases
    db.query(EntityAlias).filter(EntityAlias.party_id == source.id).update({
        "party_id": target.id,
        "match_method": "MANUAL_MERGE"
    })

    db.delete(source)
    db.commit()

    return {"message": f"Successfully merged '{source.name}' into canonical party '{target.name}'"}
