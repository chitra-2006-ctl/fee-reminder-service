from typing import List, Optional

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session, joinedload

from app import models, schemas, security
from app.database import get_db
from app.scheduler_engine import generate_schedules, run_due_reminders

router = APIRouter(prefix="/api/reminders", tags=["Reminders"])


@router.get("", response_model=List[schemas.ReminderScheduleOut])
def list_schedules(
    status: Optional[models.ScheduleStatus] = None,
    db: Session = Depends(get_db),
    _=Depends(security.get_current_user),
):
    q = db.query(models.ReminderSchedule).options(
        joinedload(models.ReminderSchedule.fee_record).joinedload(models.FeeRecord.student),
        joinedload(models.ReminderSchedule.template),
    )
    if status:
        q = q.filter(models.ReminderSchedule.status == status)
    return q.order_by(models.ReminderSchedule.scheduled_date).all()


@router.post("/generate", response_model=schemas.GenerateSchedulesResponse)
def generate(db: Session = Depends(get_db), _=Depends(security.get_current_user)):
    created, skipped = generate_schedules(db)
    return schemas.GenerateSchedulesResponse(
        created=created,
        skipped=skipped,
        message=f"Generated {created} new reminder schedule(s); {skipped} already existed.",
    )


@router.post("/trigger", response_model=schemas.TriggerRunResponse)
def trigger_now(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.require_admin),
):
    """Admin trigger panel: force-send every reminder that is currently due."""
    sent, failed = run_due_reminders(db, triggered_by=f"admin:{current_user.username}")
    return schemas.TriggerRunResponse(
        sent=sent,
        failed=failed,
        message=f"Triggered run complete -- {sent} sent, {failed} failed.",
    )
