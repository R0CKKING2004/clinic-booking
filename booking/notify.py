from django.core.mail import send_mail
from django.utils import timezone


def send_booking_email(appointment):
    patient = appointment.patient
    if not patient.email:
        return
    slot = appointment.slot
    when = timezone.localtime(slot.start_time).strftime('%d %b %Y, %I:%M %p')
    try:
        send_mail(
            subject='Appointment confirmed',
            message=(f'Hello {patient.username},\n\n'
                     f'Your appointment with Dr. {slot.doctor.user.username} '
                     f'is booked for {when}.\n'
                     f'Reason: {appointment.reason or "Not given"}\n\n'
                     'Thank you.'),
            from_email=None,
            recipient_list=[patient.email],
        )
    except OSError:      # if sending fails, don't break the booking
        pass