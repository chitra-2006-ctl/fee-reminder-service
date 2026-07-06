"""
ORM models.

Three core modules (per project scope):
  1. Student & Fee records        -> Student, FeeRecord
  2. Reminder scheduling engine   -> Template, ReminderSchedule
  3. Delivery log + admin trigger -> DeliveryLog, User
"""
import enum
from datetime import datetime

from sqlalchemy import (
    Boolean, Column, DateTime, Enum, Float, ForeignKey, Integer, String, Text
)
from sqlalchemy.orm import relationship

from app.database import Base


class FeeStatus(str, enum.Enum):
    pending = "pending"
    paid = "paid"
    overdue = "overdue"


class NotificationChannel(str, enum.Enum):
    email = "email"
    sms = "sms"


class TriggerType(str, enum.Enum):
    before_due = "before_due"      # reminder N days before due date
    on_due = "on_due"               # reminder exactly on due date
    overdue = "overdue"             # reminder after due date has passed
    receipt = "receipt"             # confirmation sent after payment


class ScheduleStatus(str, enum.Enum):
    pending = "pending"
    sent = "sent"
    failed = "failed"
    cancelled = "cancelled"


class UserRole(str, enum.Enum):
    admin = "admin"
    staff = "staff"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(80), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(120), default="")
    role = Column(Enum(UserRole), default=UserRole.admin, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    class_grade = Column(String(40), default="")
    admission_no = Column(String(40), default="")
    parent_name = Column(String(120), default="")
    email = Column(String(150), default="")
    phone = Column(String(30), default="")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    fee_records = relationship(
        "FeeRecord", back_populates="student", cascade="all, delete-orphan"
    )


class FeeRecord(Base):
    __tablename__ = "fee_records"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    fee_type = Column(String(80), nullable=False)   # Tuition, Transport, Exam, Library...
    amount = Column(Float, nullable=False)
    due_date = Column(DateTime, nullable=False)
    status = Column(Enum(FeeStatus), default=FeeStatus.pending, nullable=False)
    paid_date = Column(DateTime, nullable=True)
    notes = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    student = relationship("Student", back_populates="fee_records")
    reminders = relationship(
        "ReminderSchedule", back_populates="fee_record", cascade="all, delete-orphan"
    )


class Template(Base):
    __tablename__ = "templates"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    channel = Column(Enum(NotificationChannel), default=NotificationChannel.email)
    trigger_type = Column(Enum(TriggerType), default=TriggerType.before_due)
    offset_days = Column(Integer, default=3)   # days before/after due date
    subject = Column(String(200), default="")
    body = Column(Text, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class ReminderSchedule(Base):
    __tablename__ = "reminder_schedules"

    id = Column(Integer, primary_key=True, index=True)
    fee_record_id = Column(Integer, ForeignKey("fee_records.id"), nullable=False)
    template_id = Column(Integer, ForeignKey("templates.id"), nullable=False)
    scheduled_date = Column(DateTime, nullable=False)
    status = Column(Enum(ScheduleStatus), default=ScheduleStatus.pending)
    channel = Column(Enum(NotificationChannel), default=NotificationChannel.email)
    created_at = Column(DateTime, default=datetime.utcnow)

    fee_record = relationship("FeeRecord", back_populates="reminders")
    template = relationship("Template")
    logs = relationship("DeliveryLog", back_populates="schedule")


class DeliveryLog(Base):
    __tablename__ = "delivery_logs"

    id = Column(Integer, primary_key=True, index=True)
    schedule_id = Column(Integer, ForeignKey("reminder_schedules.id"), nullable=True)
    recipient_name = Column(String(120), default="")
    recipient_contact = Column(String(150), default="")
    channel = Column(Enum(NotificationChannel), default=NotificationChannel.email)
    subject = Column(String(200), default="")
    message = Column(Text, default="")
    status = Column(String(20), default="sent")   # sent / failed
    error_message = Column(Text, default="")
    triggered_by = Column(String(40), default="scheduler")  # scheduler / admin
    sent_at = Column(DateTime, default=datetime.utcnow)

    schedule = relationship("ReminderSchedule", back_populates="logs")
