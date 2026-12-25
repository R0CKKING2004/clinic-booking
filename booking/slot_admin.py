from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Doctor, DoctorLeave, Slot, Appointment


def deny():
    return Response({'error': 'Admin only'}, status=status.HTTP_403_FORBIDDEN)


def parse_time(value):
    try:
        return serializers.DateTimeField().to_internal_value(value)
    except (serializers.ValidationError, TypeError, AttributeError):
        return None


def time_problem(doctor, start, exclude_pk=None):
    if start is None:
        return 'Enter a valid date and time'
    if start < timezone.now():
        return 'Choose a future time'
    day = timezone.localtime(start).date()
    if DoctorLeave.objects.filter(doctor=doctor, date=day).exists():
        return 'This doctor is on leave on that day'
    clash = Slot.objects.filter(doctor=doctor, start_time=start)
    if exclude_pk:
        clash = clash.exclude(pk=exclude_pk)
    if clash.exists():
        return 'This doctor already has a slot at that time'
    return None


def slot_state(slot):
    appointment = getattr(slot, 'appointment', None)
    if appointment is not None and appointment.status == 'booked':
        return 'booked', appointment
    if appointment is not None and appointment.status == 'completed':
        return 'visited', appointment
    return ('blocked' if slot.is_booked else 'free'), appointment


def slot_dict(slot):
    state, appointment = slot_state(slot)
    booked = appointment is not None and appointment.status in ('booked', 'completed')
    return {
        'id': slot.id,
        'start_time': slot.start_time.isoformat(),
        'state': state,
        'patient_name': appointment.patient.username if booked else '',
        'patient_phone': appointment.patient.phone if booked else '',
        'appointment_id': appointment.id if booked else None,
    }


class DoctorSlotsView(APIView):
    def get(self, request, pk):
        if request.user.role != 'admin':
            return deny()
        doctor = get_object_or_404(Doctor, pk=pk)
        slots = Slot.objects.filter(doctor=doctor).select_related('appointment__patient')
        now = timezone.now()
        if request.query_params.get('scope') == 'past':
            slots = slots.filter(start_time__lt=now).order_by('-start_time')[:100]
        else:
            slots = slots.filter(start_time__gte=now).order_by('start_time')[:200]
        return Response([slot_dict(s) for s in slots])

    def post(self, request, pk):
        if request.user.role != 'admin':
            return deny()
        doctor = get_object_or_404(Doctor, pk=pk)
        start = parse_time(request.data.get('start_time'))
        problem = time_problem(doctor, start)
        if problem:
            return Response({'error': problem}, status=status.HTTP_400_BAD_REQUEST)
        slot = Slot.objects.create(doctor=doctor, start_time=start)
        return Response(slot_dict(slot), status=status.HTTP_201_CREATED)


class AdminSlotView(APIView):
    def patch(self, request, pk):
        if request.user.role != 'admin':
            return deny()
        slot = get_object_or_404(Slot.objects.select_related('doctor', 'appointment__patient'), pk=pk)
        state, _ = slot_state(slot)
        if state != 'free':
            return Response({'error': 'Only a free slot can be changed. Use the Appointments tab for booked ones.'},
                            status=status.HTTP_400_BAD_REQUEST)
        start = parse_time(request.data.get('start_time'))
        problem = time_problem(slot.doctor, start, exclude_pk=slot.pk)
        if problem:
            return Response({'error': problem}, status=status.HTTP_400_BAD_REQUEST)
        Appointment.objects.filter(slot=slot, status='cancelled').delete()
        slot.start_time = start
        slot.save()
        slot = Slot.objects.select_related('appointment__patient').get(pk=slot.pk)
        return Response(slot_dict(slot))

    def delete(self, request, pk):
        if request.user.role != 'admin':
            return deny()
        slot = get_object_or_404(Slot.objects.select_related('appointment__patient'), pk=pk)
        state, _ = slot_state(slot)
        if state != 'free':
            return Response({'error': 'Only a free slot can be deleted. Use the Appointments tab for booked ones.'},
                            status=status.HTTP_400_BAD_REQUEST)
        slot.delete()
        return Response({'status': 'deleted'})
