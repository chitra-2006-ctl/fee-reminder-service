"""
Seeds the database with a demo admin user and sample records so the app is
useful the moment it's started -- students, fee records at various statuses,
and a set of ready-to-use notification templates.

Runs automatically on startup (see main.py) but is safe to re-run: it will
not duplicate data if records already exist.
"""
import os
from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app import models
from app.security import hash_password


SAMPLE_STUDENTS = [
    dict(name="Aarav Sharma", class_grade="Grade 8 - A", admission_no="ADM-2041",
         parent_name="Rohit Sharma", email="rohit.sharma@example.com", phone="+91 90000 10001"),
    dict(name="Diya Patel", class_grade="Grade 8 - A", admission_no="ADM-2042",
         parent_name="Nikhil Patel", email="nikhil.patel@example.com", phone="+91 90000 10002"),
    dict(name="Kabir Singh", class_grade="Grade 7 - B", admission_no="ADM-2043",
         parent_name="Simran Singh", email="simran.singh@example.com", phone="+91 90000 10003"),
    dict(name="Meera Iyer", class_grade="Grade 9 - C", admission_no="ADM-2044",
         parent_name="Suresh Iyer", email="suresh.iyer@example.com", phone="+91 90000 10004"),
    dict(name="Ishaan Verma", class_grade="Grade 6 - A", admission_no="ADM-2045",
         parent_name="Pooja Verma", email="pooja.verma@example.com", phone="+91 90000 10005"),
    dict(name="Ananya Reddy", class_grade="Grade 9 - C", admission_no="ADM-2046",
         parent_name="Kiran Reddy", email="kiran.reddy@example.com", phone="+91 90000 10006"),
    dict(name="Vivaan Nair", class_grade="Grade 7 - B", admission_no="ADM-2047",
         parent_name="Anjali Nair", email="anjali.nair@example.com", phone="+91 90000 10007"),
    dict(name="Saanvi Joshi", class_grade="Grade 6 - A", admission_no="ADM-2048",
         parent_name="Manoj Joshi", email="manoj.joshi@example.com", phone="+91 90000 10008"),
]

TEMPLATES = [
    dict(
        name="Tuition Due Reminder (3 days before)",
        channel=models.NotificationChannel.email,
        trigger_type=models.TriggerType.before_due,
        offset_days=3,
        subject="Reminder: {{fee_type}} fee due on {{due_date}}",
        body=(
            "Dear {{parent_name}},\n\n"
            "This is a friendly reminder that the {{fee_type}} fee of Rs. {{amount}} "
            "for {{student_name}} ({{class_grade}}) is due on {{due_date}}.\n\n"
            "Please make the payment before the due date to avoid late fees.\n\n"
            "Thank you,\nAccounts Office"
        ),
    ),
    dict(
        name="Due Today Notice",
        channel=models.NotificationChannel.sms,
        trigger_type=models.TriggerType.on_due,
        offset_days=0,
        subject="",
        body=(
            "Dear {{parent_name}}, the {{fee_type}} fee of Rs. {{amount}} for "
            "{{student_name}} is due TODAY ({{due_date}}). Please pay at the earliest."
        ),
    ),
    dict(
        name="Overdue Fee Alert",
        channel=models.NotificationChannel.email,
        trigger_type=models.TriggerType.overdue,
        offset_days=2,
        subject="Overdue: {{fee_type}} fee for {{student_name}}",
        body=(
            "Dear {{parent_name}},\n\n"
            "Our records show the {{fee_type}} fee of Rs. {{amount}} for {{student_name}} "
            "was due on {{due_date}} and has not yet been received.\n\n"
            "Kindly clear the dues immediately to avoid further action.\n\n"
            "Accounts Office"
        ),
    ),
    dict(
        name="Payment Receipt Confirmation",
        channel=models.NotificationChannel.email,
        trigger_type=models.TriggerType.receipt,
        offset_days=0,
        subject="Receipt: {{fee_type}} fee received for {{student_name}}",
        body=(
            "Dear {{parent_name}},\n\n"
            "We confirm receipt of Rs. {{amount}} towards {{fee_type}} fee for "
            "{{student_name}}. Thank you for your prompt payment.\n\n"
            "Accounts Office"
        ),
    ),
]


def run_seed(db: Session):
    # Admin user
    admin_username = os.getenv("ADMIN_USERNAME", "admin")
    admin_password = os.getenv("ADMIN_PASSWORD", "admin123")
    if not db.query(models.User).filter(models.User.username == admin_username).first():
        db.add(
            models.User(
                username=admin_username,
                hashed_password=hash_password(admin_password),
                full_name="Administrator",
                role=models.UserRole.admin,
            )
        )
        db.commit()

    if not db.query(models.User).filter(models.User.username == "staff").first():
        db.add(
            models.User(
                username="staff",
                hashed_password=hash_password("staff123"),
                full_name="Front Office Staff",
                role=models.UserRole.staff,
            )
        )
        db.commit()

    # Students
    if db.query(models.Student).count() == 0:
        for s in SAMPLE_STUDENTS:
            db.add(models.Student(**s))
        db.commit()

    # Templates
    if db.query(models.Template).count() == 0:
        for t in TEMPLATES:
            db.add(models.Template(**t))
        db.commit()

    # Fee records - only seed once
    if db.query(models.FeeRecord).count() == 0:
        students = db.query(models.Student).all()
        now = datetime.utcnow()
        fee_types = ["Tuition Fee", "Transport Fee", "Exam Fee", "Library Fee"]

        for i, student in enumerate(students):
            # Overdue record
            db.add(models.FeeRecord(
                student_id=student.id,
                fee_type=fee_types[i % len(fee_types)],
                amount=4500 + (i * 150),
                due_date=now - timedelta(days=5 + i),
                status=models.FeeStatus.overdue,
            ))
            # Upcoming pending record
            db.add(models.FeeRecord(
                student_id=student.id,
                fee_type="Tuition Fee",
                amount=6000 + (i * 100),
                due_date=now + timedelta(days=2 + i),
                status=models.FeeStatus.pending,
            ))
            # Already paid record
            db.add(models.FeeRecord(
                student_id=student.id,
                fee_type="Exam Fee",
                amount=1200,
                due_date=now - timedelta(days=20),
                paid_date=now - timedelta(days=22),
                status=models.FeeStatus.paid,
            ))
        db.commit()
