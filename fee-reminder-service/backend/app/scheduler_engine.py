"""
Schedule engine (Module 2 of the project).

Two responsibilities:
  1. generate_schedules() -- looks at active fee records + active templates
     and creates ReminderSchedule rows for any that don't exist yet.
  2. run_due_reminders() -- finds schedules whose scheduled_date has arrived
     and are still "pending", sends them via the notifier, and writes a
     DeliveryLog row for every attempt (success or failure).

Both are plain functions (not tied to the request/response cycle) so they
can be called from an API route (admin trigger / manual "Generate") or from
the APScheduler background job on a timer.
"""
from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app import models
from app.notifier import render_template, send_notification


def _due_date_context(fee_record: models.FeeRecord) -> dict:
    student = fee_record.student
    return {
        "student_name": student.name if student else "",
        "parent_name": student.parent_name if student else "",
        "fee_type": fee_record.fee_type,
        "amount": f"{fee_record.amount:,.2f}",
        "due_date": fee_record.due_date.strftime("%d %b %Y"),
        "class_grade": student.class_grade if student else "",
    }


def generate_schedules(db: Session) -> tuple[int, int]:
    """Create ReminderSchedule rows for every (fee_record, template) pair
    that doesn't already have one. Returns (created_count, skipped_count)."""
    created = 0
    skipped = 0

    templates = (
        db.query(models.Template).filter(models.Template.is_active.is_(True)).all()
    )
    fee_records = (
        db.query(models.FeeRecord)
        .filter(models.FeeRecord.status != models.FeeStatus.paid)
        .all()
    )

    existing_pairs = {
        (r.fee_record_id, r.template_id)
        for r in db.query(models.ReminderSchedule).all()
    }

    for fee in fee_records:
        for tpl in templates:
            if (fee.id, tpl.id) in existing_pairs:
                skipped += 1
                continue

            if tpl.trigger_type == models.TriggerType.before_due:
                scheduled_date = fee.due_date - timedelta(days=tpl.offset_days)
            elif tpl.trigger_type == models.TriggerType.on_due:
                scheduled_date = fee.due_date
            elif tpl.trigger_type == models.TriggerType.overdue:
                scheduled_date = fee.due_date + timedelta(days=tpl.offset_days)
            else:  # receipt templates are triggered by payment, not the scheduler
                continue

            schedule = models.ReminderSchedule(
                fee_record_id=fee.id,
                template_id=tpl.id,
                scheduled_date=scheduled_date,
                status=models.ScheduleStatus.pending,
                channel=tpl.channel,
            )
            db.add(schedule)
            created += 1

    db.commit()
    return created, skipped


def run_due_reminders(db: Session, triggered_by: str = "scheduler") -> tuple[int, int]:
    """Send every pending schedule whose date has arrived. Returns (sent, failed)."""
    now = datetime.utcnow()
    due_schedules = (
        db.query(models.ReminderSchedule)
        .filter(
            models.ReminderSchedule.status == models.ScheduleStatus.pending,
            models.ReminderSchedule.scheduled_date <= now,
        )
        .all()
    )

    sent = 0
    failed = 0

    for schedule in due_schedules:
        fee = schedule.fee_record
        tpl = schedule.template
        student = fee.student if fee else None

        recipient_contact = ""
        if tpl.channel == models.NotificationChannel.email:
            recipient_contact = student.email if student else ""
        else:
            recipient_contact = student.phone if student else ""

        context = _due_date_context(fee)
        subject = render_template(tpl.subject, context)
        message = render_template(tpl.body, context)

        result = send_notification(
            channel=tpl.channel.value,
            recipient=recipient_contact,
            subject=subject,
            message=message,
        )

        schedule.status = (
            models.ScheduleStatus.sent if result.success else models.ScheduleStatus.failed
        )

        log = models.DeliveryLog(
            schedule_id=schedule.id,
            recipient_name=student.name if student else "Unknown",
            recipient_contact=recipient_contact,
            channel=tpl.channel,
            subject=subject,
            message=message,
            status="sent" if result.success else "failed",
            error_message=result.error_message,
            triggered_by=triggered_by,
        )
        db.add(log)

        if result.success:
            sent += 1
        else:
            failed += 1

        # keep fee record status in sync with real-world lateness
        if fee.status == models.FeeStatus.pending and fee.due_date < now:
            fee.status = models.FeeStatus.overdue

    db.commit()
    return sent, failed


def send_receipt(db: Session, fee_record: models.FeeRecord, triggered_by: str = "admin") -> bool:
    """Send a payment confirmation using the active 'receipt' template, if any."""
    template = (
        db.query(models.Template)
        .filter(
            models.Template.trigger_type == models.TriggerType.receipt,
            models.Template.is_active.is_(True),
        )
        .first()
    )
    if not template:
        return False

    student = fee_record.student
    context = _due_date_context(fee_record)
    subject = render_template(template.subject, context)
    message = render_template(template.body, context)

    recipient_contact = (
        student.email if template.channel == models.NotificationChannel.email else student.phone
    ) if student else ""

    result = send_notification(
        channel=template.channel.value,
        recipient=recipient_contact,
        subject=subject,
        message=message,
    )

    log = models.DeliveryLog(
        schedule_id=None,
        recipient_name=student.name if student else "Unknown",
        recipient_contact=recipient_contact,
        channel=template.channel,
        subject=subject,
        message=message,
        status="sent" if result.success else "failed",
        error_message=result.error_message,
        triggered_by=triggered_by,
    )
    db.add(log)
    db.commit()
    return result.success
