from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app import models, schemas, security
from app.database import get_db

router = APIRouter(prefix="/api/students", tags=["Students"])


@router.get("", response_model=List[schemas.StudentOut])
def list_students(
    search: Optional[str] = Query(None, description="Search by name, admission no, or class"),
    is_active: Optional[bool] = None,
    db: Session = Depends(get_db),
    _=Depends(security.get_current_user),
):
    q = db.query(models.Student)
    if search:
        like = f"%{search}%"
        q = q.filter(
            (models.Student.name.ilike(like))
            | (models.Student.admission_no.ilike(like))
            | (models.Student.class_grade.ilike(like))
        )
    if is_active is not None:
        q = q.filter(models.Student.is_active == is_active)
    return q.order_by(models.Student.name).all()


@router.get("/{student_id}", response_model=schemas.StudentOut)
def get_student(student_id: int, db: Session = Depends(get_db), _=Depends(security.get_current_user)):
    student = db.query(models.Student).get(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.post("", response_model=schemas.StudentOut, status_code=201)
def create_student(payload: schemas.StudentCreate, db: Session = Depends(get_db), _=Depends(security.get_current_user)):
    student = models.Student(**payload.model_dump())
    db.add(student)
    db.commit()
    db.refresh(student)
    return student


@router.put("/{student_id}", response_model=schemas.StudentOut)
def update_student(
    student_id: int,
    payload: schemas.StudentUpdate,
    db: Session = Depends(get_db),
    _=Depends(security.get_current_user),
):
    student = db.query(models.Student).get(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(student, field, value)
    db.commit()
    db.refresh(student)
    return student


@router.delete("/{student_id}", status_code=204)
def delete_student(
    student_id: int,
    db: Session = Depends(get_db),
    _=Depends(security.require_admin),
):
    student = db.query(models.Student).get(student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    db.delete(student)
    db.commit()
    return None
