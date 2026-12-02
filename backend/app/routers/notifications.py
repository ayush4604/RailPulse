from datetime import datetime, timezone
import time
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Notification, SystemLog
from app.schemas import NotificationCreate, NotificationSchema

router = APIRouter(prefix="/api", tags=["Notifications"])


@router.get("/notifications", response_model=list[NotificationSchema])
def list_notifications(
    portal: str = Query(default="passenger"),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Notification)
        .filter(Notification.portal == portal)
        .order_by(Notification.created_at.desc())
        .all()
    )
    return [
        {
            "id": n.id,
            "portal": n.portal,
            "title": n.title,
            "message": n.message,
            "severity": n.severity,
            "timestamp": n.timestamp,
            "read": n.read,
        }
        for n in rows
    ]


@router.post("/notifications", response_model=NotificationSchema, status_code=201)
def create_notification(payload: NotificationCreate, db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    nid = f"NTF-{int(time.time() * 1000)}"
    item = Notification(
        id=nid,
        portal=payload.portal,
        title=payload.title.strip(),
        message=payload.message.strip(),
        severity=payload.severity,
        timestamp="Just now",
        read=False,
        created_at=now,
    )
    db.add(item)
    db.add(
        SystemLog(
            id=f"LOG-{int(time.time() * 1000)}",
            timestamp=now.strftime("%H:%M:%S"),
            service="Advisory Broadcast",
            event=f"Published {payload.severity} advisory: {payload.title.strip()}",
            status="delayed" if payload.severity in ("warning", "danger") else "on_time",
            created_at=now,
        )
    )
    db.commit()
    return {
        "id": item.id,
        "portal": item.portal,
        "title": item.title,
        "message": item.message,
        "severity": item.severity,
        "timestamp": item.timestamp,
        "read": item.read,
    }


@router.post("/notifications/mark-read")
def mark_all_read(
    portal: str = Query(default="passenger"),
    db: Session = Depends(get_db),
):
    db.query(Notification).filter(Notification.portal == portal).update({"read": True})
    db.commit()
    return {"status": "ok", "portal": portal}
