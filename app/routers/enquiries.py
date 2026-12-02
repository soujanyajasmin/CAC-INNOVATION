from typing import List, Optional
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.config import settings
from app.database.session import get_db
from app.core.permissions import require_admin
from app.models.content import Enquiry
from app.models.user import User
from app.schemas.content import EnquiryCreate, EnquiryUpdateStatus, EnquiryOut
from app.services.crm_service import CRMService
from app.services.email_service import send_email

router = APIRouter(prefix="/enquiries", tags=["Lead Generation & Enquiries"])


@router.post("/public", response_model=EnquiryOut, status_code=status.HTTP_201_CREATED)
def submit_enquiry_public(
    enquiry_in: EnquiryCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Public lead submission from website and consultation forms"""
    created = CRMService.create_enquiry(db, enquiry_in)

    # Notify admin inbox
    if settings.ADMIN_NOTIFY_EMAIL:
        admin_body = (
            f"New enquiry submitted:\n\n"
            f"Name: {getattr(created, 'name', None) or getattr(enquiry_in, 'name', 'N/A')}\n"
            f"Email: {getattr(created, 'email', None) or getattr(enquiry_in, 'email', 'N/A')}\n"
            f"Phone: {getattr(created, 'phone', None) or getattr(enquiry_in, 'phone', 'N/A')}\n"
            f"Company: {getattr(created, 'company', None) or getattr(enquiry_in, 'company', 'N/A')}\n"
            f"Service Interest: {getattr(created, 'service_interest', None) or getattr(enquiry_in, 'service_interest', 'N/A')}\n"
            f"Message:\n{getattr(created, 'message', None) or getattr(enquiry_in, 'message', '')}"
        )
        background_tasks.add_task(
            send_email,
            to_email=settings.ADMIN_NOTIFY_EMAIL,
            subject=f"New Enquiry from {getattr(created, 'name', None) or getattr(enquiry_in, 'name', 'Visitor')}",
            body_text=admin_body,
        )

    # Send confirmation email to the person who submitted the enquiry
    sender_email = getattr(created, "email", None) or getattr(enquiry_in, "email", None)
    sender_name = getattr(created, "name", None) or getattr(enquiry_in, "name", "there")
    if sender_email:
        user_body = (
            f"Hi {sender_name},\n\n"
            "Thank you for reaching out to CTRL ALT CRAC INNOVATIONS. "
            "We have received your enquiry and our team will get back to you shortly.\n\n"
            "Best regards,\n"
            "CTRL ALT CRAC INNOVATIONS"
        )
        background_tasks.add_task(
            send_email,
            to_email=sender_email,
            subject="We Received Your Enquiry — CTRL ALT CRAC INNOVATIONS",
            body_text=user_body,
        )

    return created


@router.get("/admin", response_model=List[EnquiryOut])
def list_enquiries_admin(
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    """Admin endpoint to view, filter and qualify pipeline enquiries"""
    query = db.query(Enquiry)
    if status_filter:
        query = query.filter(Enquiry.status == status_filter)
    return query.order_by(Enquiry.lead_score.desc(), Enquiry.created_at.desc()).all()


@router.patch("/{enquiry_id}/status", response_model=EnquiryOut)
def update_enquiry_status(
    enquiry_id: int,
    update_data: EnquiryUpdateStatus,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    updated = CRMService.update_status(db, enquiry_id, update_data, current_user.email)
    if not updated:
        raise HTTPException(status_code=404, detail="Enquiry not found")
    return updated