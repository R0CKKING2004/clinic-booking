from django.utils import timezone

from .models import Appointment


def token_info(appointment):
    """Return (token number, patients ahead) for this appointment."""
    if appointment.status == 'cancelled':
        return None, None
    slot = appointment.slot
    day = timezone.localtime(slot.start_time).date()
    same_day = Appointment.objects.filter(
        slot__doctor=slot.doctor,
        slot__start_time__date=day,
        status__in=['booked', 'completed'],
    )
    earlier = same_day.filter(slot__start_time__lt=slot.start_time)
    token = earlier.count() + 1
    ahead = earlier.filter(status='booked').count()
    return token, ahead
