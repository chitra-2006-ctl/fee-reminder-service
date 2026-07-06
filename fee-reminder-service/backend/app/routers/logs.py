from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app import models, schemas, security
from app.database import get_db

router = APIRouter(prefix="/api/logs", tags=["Delivery Logs"])


@router.get("", response_model=List[schemas.DeliveryLogOut])
def list_logs(
    status: Optional[str] = None,
    channel: Optional[models.NotificationChannel] = None,
    search: Optional[str] = Query(None, description="Search by recipient name"),
    limit: int = 200,
    db: Session = Depends(get_db),
    _=Depends(security.get_current_user),
):
    q = db.query(models.DeliveryLog)
    if status:
        q = q.filter(models.DeliveryLog.status == status)
    if channel:
        q = q.filter(models.DeliveryLog.channel == channel)
    if search:
        q = q.filter(models.DeliveryLog.recipient_name.ilike(f"%{search}%"))
    return q.order_by(models.DeliveryLog.sent_at.desc()).limit(limit).all()
