import os
import logging
import requests
from django.core.mail import send_mail
from django.utils import timezone

from .tokens import token_info

logger = logging.getLogger(__name__)


def _send(to, subject, message):
    if not to:
        return
    api_key = os.environ.get('BREVO_API_KEY')
    try:
        if api_key:
            res = requests.post(
                'https://api.brevo.com/v3/smtp/email',
                headers={'api-key': api_key},
                json={'sender': {'name': 'Vairam Hospital', 'email': os.environ.get('SENDER_EMAIL', '')},
                      'to': [{'email': to}],
                      'subject': subject,
                      'textContent': message},
                timeout=10,
            )
            res.raise_for_status()
        else:
            send_mail(subject, message, None, [to])
    except Exception:
        logger.exception('Email failed')


def _details(appointment):
    slot = appointment.slot
    when = timezone.localtime(slot.start_time).strftime('%d %b %Y, %I:%M %p')
    return slot, when


def _payment_line(appointment):
    if appointment.amount:
        return f'\nPayment: Rs {appointment.amount} ({appointment.payment_status.replace("_", " ")})'
    return ''


def _queue_line(appointment):
    token, ahead = token_info(appointment)
    if token is None:
        return ''
    if ahead == 0:
        return f'\nToken number: {token}. You are first in the queue.'
    word = 'patient is' if ahead == 1 else 'patients are'
    return f'\nToken number: {token}. {ahead} {word} ahead of you.'


def notify_booked(appointment):
    slot, when = _details(appointment)
    patient, doctor = appointment.patient, slot.doctor.user
    reason = appointment.reason or 'Not given'
    pay = _payment_line(appointment)
    queue = _queue_line(appointment)
    _send(patient.email, 'Appointment confirmed - Vairam Hospital',
          f'Hello {patient.username},\n\nYour appointment with Dr. {doctor.username} is booked for {when}.\nReason: {reason}{pay}{queue}')
    _send(doctor.email, 'New appointment booked - Vairam Hospital',
          f'Hello Dr. {doctor.username},\n\n{patient.username} booked an appointment on {when}.\nReason: {reason}{pay}{queue}')


def notify_cancelled(appointment, cancelled_by):
    slot, when = _details(appointment)
    patient, doctor = appointment.patient, slot.doctor.user
    text = f'The appointment on {when} between {patient.username} and Dr. {doctor.username} was cancelled by {cancelled_by.username}.'
    _send(patient.email, 'Appointment cancelled - Vairam Hospital', text)
    _send(doctor.email, 'Appointment cancelled - Vairam Hospital', text)


def notify_completed(appointment):
    slot, when = _details(appointment)
    patient = appointment.patient
    _send(patient.email, 'Appointment completed - Vairam Hospital',
          f'Hello {patient.username},\n\nYour appointment on {when} with Dr. {slot.doctor.user.username} is marked completed. Thank you.')
