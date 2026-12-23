from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Slot, Appointment
from .notify import notify_booked
from .serializers import AppointmentSerializer

FEE = 25


class PayAndBookView(APIView):
    def post(self, request):
        if request.user.role != 'patient':
            return Response({'error': 'Only patients can book'}, status=status.HTTP_403_FORBIDDEN)
        if request.data.get('payment') != 'demo':
            return Response({'error': 'Payment is required'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            slot = get_object_or_404(Slot.objects.select_for_update(), id=request.data.get('slot_id'))
            if slot.is_booked or slot.start_time < timezone.now():
                return Response({'error': 'Slot not available'}, status=status.HTTP_400_BAD_REQUEST)
            Appointment.objects.filter(slot=slot, status='cancelled').delete()
            appointment = Appointment.objects.create(
                patient=request.user,
                slot=slot,
                reason=request.data.get('reason', ''),
                amount=FEE,
                payment_status='demo_paid')
            slot.is_booked = True
            slot.save()

        notify_booked(appointment)
        return Response(AppointmentSerializer(appointment).data, status=status.HTTP_201_CREATED)
