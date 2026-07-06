from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models import FeeStatus, NotificationChannel, ScheduleStatus, TriggerType, UserRole


# ---------- Auth ----------
class LoginRequest(BaseModel):
    username: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    full_name: str
    role: UserRole


# ---------- Student ----------
class StudentBase(BaseModel):
    name: str
    class_grade: str = ""
    admission_no: str = ""
    parent_name: str = ""
    email: str = ""
    phone: str = ""
    is_active: bool = True


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    name: Optional[str] = None
    class_grade: Optional[str] = None
    admission_no: Optional[str] = None
    parent_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    is_active: Optional[bool] = None


class StudentOut(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


# ---------- Fee Record ----------
class FeeRecordBase(BaseModel):
    student_id: int
    fee_type: str
    amount: float = Field(gt=0)
    due_date: datetime
    status: FeeStatus = FeeStatus.pending
    notes: str = ""


class FeeRecordCreate(FeeRecordBase):
    pass


class FeeRecordUpdate(BaseModel):
    fee_type: Optional[str] = None
    amount: Optional[float] = None
    due_date: Optional[datetime] = None
    status: Optional[FeeStatus] = None
    paid_date: Optional[datetime] = None
    notes: Optional[str] = None


class FeeRecordOut(FeeRecordBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    paid_date: Optional[datetime] = None
    created_at: datetime
    student: Optional[StudentOut] = None


# ---------- Template ----------
class TemplateBase(BaseModel):
    name: str
    channel: NotificationChannel = NotificationChannel.email
    trigger_type: TriggerType = TriggerType.before_due
    offset_days: int = 3
    subject: str = ""
    body: str
    is_active: bool = True


class TemplateCreate(TemplateBase):
    pass


class TemplateUpdate(BaseModel):
    name: Optional[str] = None
    channel: Optional[NotificationChannel] = None
    trigger_type: Optional[TriggerType] = None
    offset_days: Optional[int] = None
    subject: Optional[str] = None
    body: Optional[str] = None
    is_active: Optional[bool] = None


class TemplateOut(TemplateBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    created_at: datetime


# ---------- Reminder Schedule ----------
class ReminderScheduleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    fee_record_id: int
    template_id: int
    scheduled_date: datetime
    status: ScheduleStatus
    channel: NotificationChannel
    created_at: datetime
    fee_record: Optional[FeeRecordOut] = None
    template: Optional[TemplateOut] = None


class GenerateSchedulesResponse(BaseModel):
    created: int
    skipped: int
    message: str


class TriggerRunResponse(BaseModel):
    sent: int
    failed: int
    message: str


# ---------- Delivery Log ----------
class DeliveryLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    schedule_id: Optional[int] = None
    recipient_name: str
    recipient_contact: str
    channel: NotificationChannel
    subject: str
    message: str
    status: str
    error_message: str
    triggered_by: str
    sent_at: datetime


# ---------- Dashboard ----------
class DashboardStats(BaseModel):
    total_students: int
    total_fee_records: int
    pending_amount: float
    paid_amount: float
    overdue_count: int
    reminders_sent_today: int
    reminders_pending: int
    upcoming_due_7_days: int
