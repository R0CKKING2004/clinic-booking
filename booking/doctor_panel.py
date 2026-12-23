from django.utils import timezone
from rest_framework import generics, serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Doctor, DoctorLeave, Slot, Appointment
from .notify import notify_cancelled
from .serializers import SlotCreateSerializer


def get_doctor(request):
    if request.user.role != 'doctor':
        raise PermissionDenied('Doctors only')
    doctor = Doctor.objects.filter(user=request.user).first()
    if doctor is None:
        raise PermissionDenied('No doctor profile for this user')
    return doctor


class DoctorStatsView(APIView):
    def get(self, request):
        doctor = get_doctor(request)
        today = timezone.localdate()
        mine = Appointment.objects.filter(slot__doctor=doctor)
        return Response({
            'upcoming': mine.filter(status='booked', slot__start_time__gte=timezone.now()).count(),
            'today': mine.filter(status='booked', slot__start_time__date=today).count(),
            'visited': mine.filter(status='completed').count(),
            'cancelled': mine.filter(status='cancelled').count(),
            'free_today': Slot.objects.filter(
                doctor=doctor, is_booked=False,
                start_time__date=today, start_time__gte=timezone.now()).count(),
            'on_leave': DoctorLeave.objects.filter(doctor=doctor, date=today).exists(),
        })


class LeaveTodayView(APIView):
    def post(self, request):
        doctor = get_doctor(request)
        today = timezone.localdate()
        leave, created = DoctorLeave.objects.get_or_create(doctor=doctor, date=today)
        if not created:
            return Response({'error': 'You are already on leave today'}, status=status.HTTP_400_BAD_REQUEST)

        booked = list(Appointment.objects.filter(
            slot__doctor=doctor, slot__start_time__date=today, status='booked'
        ).select_related('slot', 'patient'))
        for appointment in booked:
            appointment.status = 'cancelled'
            appointment.save()
            notify_cancelled(appointment, request.user)

        todays_slots = Slot.objects.filter(doctor=doctor, start_time__date=today)
        todays_slots.filter(appointment__isnull=True).delete()
        todays_slots.filter(appointment__isnull=False).update(is_booked=True)
        return Response({'status': 'on leave', 'cancelled': len(booked)})


class CreateSlotView(generics.CreateAPIView):
    serializer_class = SlotCreateSerializer

    def perform_create(self, serializer):
        doctor = get_doctor(self.request)
        start = serializer.validated_data['start_time']
        if start < timezone.now():
            raise serializers.ValidationError('Choose a future time')
        day = timezone.localtime(start).date()
        if DoctorLeave.objects.filter(doctor=doctor, date=day).exists():
            raise serializers.ValidationError('You are on leave on this day')
        if Slot.objects.filter(doctor=doctor, start_time=start).exists():
            raise serializers.ValidationError('You already have a slot at this time')
        serializer.save(doctor=doctor)
