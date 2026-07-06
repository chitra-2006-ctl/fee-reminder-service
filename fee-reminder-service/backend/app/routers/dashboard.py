from datetime import datetime, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app import models, schemas, security
from app.database import get_db

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=schemas.DashboardStats)
def stats(db: Session = Depends(get_db), _=Depends(security.get_current_user)):
    now = datetime.utcnow()
    today_start = datetime(now.year, now.month, now.day)
    week_ahead = now + timedelta(days=7)

    total_students = db.query(func.count(models.Student.id)).scalar() or 0
    total_fee_records = db.query(func.count(models.FeeRecord.id)).scalar() or 0

    pending_amount = (
        db.query(func.coalesce(func.sum(models.FeeRecord.amount), 0.0))
        .filter(models.FeeRecord.status.in_([models.FeeStatus.pending, models.FeeStatus.overdue]))
        .scalar()
        or 0.0
    )
    paid_amount = (
        db.query(func.coalesce(func.sum(models.FeeRecord.amount), 0.0))
        .filter(models.FeeRecord.status == models.FeeStatus.paid)
        .scalar()
        or 0.0
    )
    overdue_count = (
        db.query(func.count(models.FeeRecord.id))
        .filter(models.FeeRecord.status == models.FeeStatus.overdue)
        .scalar()
        or 0
    )
    reminders_sent_today = (
        db.query(func.count(models.DeliveryLog.id))
        .filter(models.DeliveryLog.sent_at >= today_start, models.DeliveryLog.status == "sent")
        .scalar()
        or 0
    )
    reminders_pending = (
        db.query(func.count(models.ReminderSchedule.id))
        .filter(models.ReminderSchedule.status == models.ScheduleStatus.pending)
        .scalar()
        or 0
    )
    upcoming_due_7_days = (
        db.query(func.count(models.FeeRecord.id))
        .filter(
            models.FeeRecord.status == models.FeeStatus.pending,
            models.FeeRecord.due_date >= now,
            models.FeeRecord.due_date <= week_ahead,
        )
        .scalar()
        or 0
    )

    return schemas.DashboardStats(
        total_students=total_students,
        total_fee_records=total_fee_records,
        pending_amount=pending_amount,
        paid_amount=paid_amount,
        overdue_count=overdue_count,
        reminders_sent_today=reminders_sent_today,
        reminders_pending=reminders_pending,
        upcoming_due_7_days=upcoming_due_7_days,
    )
