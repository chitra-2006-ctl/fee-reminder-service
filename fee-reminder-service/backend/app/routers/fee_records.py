from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app import models, schemas, security
from app.database import get_db
from app.scheduler_engine import send_receipt

router = APIRouter(prefix="/api/fee-records", tags=["Fee Records"])


@router.get("", response_model=List[schemas.FeeRecordOut])
def list_fee_records(
    status: Optional[models.FeeStatus] = None,
    student_id: Optional[int] = None,
    db: Session = Depends(get_db),
    _=Depends(security.get_current_user),
):
    q = db.query(models.FeeRecord).options(joinedload(models.FeeRecord.student))
    if status:
        q = q.filter(models.FeeRecord.status == status)
    if student_id:
        q = q.filter(models.FeeRecord.student_id == student_id)
    return q.order_by(models.FeeRecord.due_date).all()


@router.get("/{record_id}", response_model=schemas.FeeRecordOut)
def get_fee_record(record_id: int, db: Session = Depends(get_db), _=Depends(security.get_current_user)):
    record = db.query(models.FeeRecord).options(joinedload(models.FeeRecord.student)).get(record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Fee record not found")
    return record


@router.post("", response_model=schemas.FeeRecordOut, status_code=201)
def create_fee_record(payload: schemas.FeeRecordCreate, db: Session = Depends(get_db), _=Depends(security.get_current_user)):
    student = db.query(models.Student).get(payload.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    record = models.FeeRecord(**payload.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


@router.put("/{record_id}", response_model=schemas.FeeRecordOut)
def update_fee_record(
    record_id: int,
    payload: schemas.FeeRecordUpdate,
    db: Session = Depends(get_db),
    _=Depends(security.get_current_user),
):
    record = db.query(models.FeeRecord).get(record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Fee record not found")

    data = payload.model_dump(exclude_unset=True)
    was_paid = record.status == models.FeeStatus.paid
    for field, value in data.items():
        setattr(record, field, value)

    if record.status == models.FeeStatus.paid and not was_paid:
        record.paid_date = record.paid_date or datetime.utcnow()
        db.commit()
        db.refresh(record)
        send_receipt(db, record, triggered_by="admin")
    else:
        db.commit()
        db.refresh(record)

    return record


@router.delete("/{record_id}", status_code=204)
def delete_fee_record(
    record_id: int,
    db: Session = Depends(get_db),
    _=Depends(security.require_admin),
):
    record = db.query(models.FeeRecord).get(record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Fee record not found")
    db.delete(record)
    db.commit()
    return None
