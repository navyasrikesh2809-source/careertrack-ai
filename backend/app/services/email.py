from email.message import EmailMessage
import smtplib
import ssl

from app.core.config import get_settings


def send_password_reset_email(email: str, token: str) -> None:
    settings = get_settings()
    if not settings.smtp_is_configured or not settings.smtp_host or not settings.smtp_from_email:
        raise RuntimeError("SMTP settings are incomplete.")

    reset_url = f"{settings.frontend_url.rstrip('/')}/reset-password?token={token}"
    message = EmailMessage()
    message["Subject"] = "Reset your CareerTrack AI password"
    message["From"] = settings.smtp_from_email
    message["To"] = email
    message.set_content(
        "We received a request to reset your CareerTrack AI password.\n\n"
        f"Use this link within 30 minutes: {reset_url}\n\n"
        "If you did not request a reset, you can ignore this message."
    )

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as smtp:
        if settings.smtp_use_tls:
            smtp.starttls(context=ssl.create_default_context())
        if settings.smtp_username and settings.smtp_password:
            smtp.login(settings.smtp_username, settings.smtp_password.get_secret_value())
        smtp.send_message(message)
