"""
Mock notification provider.

In a production system this module would call a real email (SMTP/SendGrid)
or SMS (Twilio/MSG91) provider. For this project, sending is simulated and
always logged to the DeliveryLog table so the schedule engine, templates,
and admin trigger panel can be demonstrated end-to-end without needing
paid third-party credentials.

Swap `send_notification` for a real provider call when ready -- callers do
not need to change.
"""
import random
from dataclasses import dataclass


@dataclass
class SendResult:
    success: bool
    error_message: str = ""


def render_template(body: str, context: dict) -> str:
    """Very small {{placeholder}} renderer -- no external templating dep needed."""
    rendered = body
    for key, value in context.items():
        rendered = rendered.replace("{{" + key + "}}", str(value))
    return rendered


def send_notification(channel: str, recipient: str, subject: str, message: str) -> SendResult:
    """
    Simulates sending an email or SMS.
    Fails ~3% of the time (missing contact info) so the delivery log and
    dashboard have realistic failure cases to display.
    """
    if not recipient:
        return SendResult(success=False, error_message="No contact information on file")

    if random.random() < 0.03:
        return SendResult(success=False, error_message="Delivery provider timeout")

    return SendResult(success=True)
