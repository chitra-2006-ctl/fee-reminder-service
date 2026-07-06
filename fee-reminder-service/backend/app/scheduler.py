import os

from apscheduler.schedulers.background import BackgroundScheduler

from app.database import SessionLocal
from app.scheduler_engine import generate_schedules, run_due_reminders

_scheduler = BackgroundScheduler()


def _job():
    db = SessionLocal()
    try:
        generate_schedules(db)
        run_due_reminders(db, triggered_by="scheduler")
    finally:
        db.close()


def start_scheduler():
    interval = int(os.getenv("SCHEDULER_INTERVAL_MINUTES", "5"))
    if not _scheduler.get_jobs():
        _scheduler.add_job(_job, "interval", minutes=interval, id="reminder_job")
    if not _scheduler.running:
        _scheduler.start()


def stop_scheduler():
    if _scheduler.running:
        _scheduler.shutdown(wait=False)
