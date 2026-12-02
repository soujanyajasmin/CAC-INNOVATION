import smtplib
import ssl
from email.message import EmailMessage
from typing import Optional
from app.core.config import settings


def is_smtp_configured() -> bool:
    return bool(
        settings.SMTP_HOST
        and settings.SMTP_PORT
        and settings.SMTP_USERNAME
        and settings.SMTP_PASSWORD
    )


def send_email(
    to_email: str,
    subject: str,
    body_text: str,
    body_html: Optional[str] = None,
) -> bool:
    """Send an email over SMTP using STARTTLS/SSL. Returns True on success."""
    if not is_smtp_configured():
        print("[SMTP] Skipped sending email: SMTP settings are incomplete.")
        return False

    sender = settings.SMTP_FROM_EMAIL or settings.SMTP_USERNAME
    msg = EmailMessage()
    msg["From"] = sender
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.set_content(body_text)

    if body_html:
        msg.add_alternative(body_html, subtype="html")

    try:
        port = int(settings.SMTP_PORT)
        context = ssl.create_default_context()

        if port == 465 and not settings.SMTP_USE_TLS:
            with smtplib.SMTP_SSL(settings.SMTP_HOST, port, context=context, timeout=15) as server:
                server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
                server.send_message(msg)
        else:
            with smtplib.SMTP(settings.SMTP_HOST, port, timeout=15) as server:
                server.ehlo()
                if settings.SMTP_USE_TLS:
                    server.starttls(context=context)
                    server.ehlo()
                server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
                server.send_message(msg)

        print(f"[SMTP] Email sent successfully to {to_email}")
        return True
    except Exception as exc:
        print(f"[SMTP] Failed to send email to {to_email}: {exc}")
        return False