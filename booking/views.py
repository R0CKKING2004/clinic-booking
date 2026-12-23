from django.contrib.auth import password_validation
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User, Doctor, Slot, Appointment
from .notify import notify_booked, notify_cancelled, notify_completed
from .serializers import (SignupSerializer, DoctorSerializer, SlotSerializer,
                          AppointmentSerializer, SlotCreateSerializer,
                          DoctorCreateSerializer, ProfileSerializer,
                          DoctorRegisterSerializer)


class SignupView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = SignupSerializer
    permission_classes = [AllowAny]
    authentication_classes = []


class DoctorListView(generics.ListAPIView):
    queryset = Doctor.objects.select_related('user')
    serializer_class = DoctorSerializer


class SlotListView(generics.ListAPIView):
    serializer_class = SlotSerializer

    def get_queryset(self):
        slots = Slot.objects.filter(is_booked=False, start_time__gte=timezone.now())
        slots = slots.order_by('start_time')
        doctor_id = self.request.query_params.get('doctor')
        if doctor_id:
            slots = slots.filter(doctor_id=doctor_id)
        return slots


class BookAppointmentView(APIView):
    def post(self, request):
        if request.user.role != 'patient':
            return Response({'error': 'Only patients can book'}, status=status.HTTP_403_FORBIDDEN)

        with transaction.atomic():
            slot = get_object_or_404(
                Slot.objects.select_for_update(),
                id=request.data.get('slot_id'))
            if slot.is_booked or slot.start_time < timezone.now():
                return Response({'error': 'Slot not available'}, status=status.HTTP_400_BAD_REQUEST)

            Appointment.objects.filter(slot=slot, status='cancelled').delete()
            appointment = Appointment.objects.create(
                patient=request.user,
                slot=slot,
                reason=request.data.get('reason', ''))
            slot.is_booked = True
            slot.save()

        notify_booked(appointment)
        return Response(AppointmentSerializer(appointment).data, status=status.HTTP_201_CREATED)


class MyAppointmentsView(generics.ListAPIView):
    serializer_class = AppointmentSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == 'doctor':
            return Appointment.objects.filter(slot__doctor__user=user).order_by('slot__start_time')
        if user.role == 'admin':
            return Appointment.objects.all().order_by('slot__start_time')
        return Appointment.objects.filter(patient=user).order_by('slot__start_time')


class CancelAppointmentView(APIView):
    def post(self, request, pk):
        appointment = get_object_or_404(Appointment, pk=pk)
        is_owner = appointment.patient == request.user
        is_doctor = appointment.slot.doctor.user == request.user
        if not (is_owner or is_doctor):
            return Response({'error': 'Not allowed'}, status=status.HTTP_403_FORBIDDEN)
        if appointment.status != 'booked':
            return Response({'error': 'Cannot cancel'}, status=status.HTTP_400_BAD_REQUEST)

        appointment.status = 'cancelled'
        appointment.save()
        appointment.slot.is_booked = False
        appointment.slot.save()
        notify_cancelled(appointment, request.user)
        return Response({'status': 'cancelled'})


class CompleteAppointmentView(APIView):
    def post(self, request, pk):
        appointment = get_object_or_404(Appointment, pk=pk, slot__doctor__user=request.user)
        if appointment.status != 'booked':
            return Response({'error': 'Cannot complete'}, status=status.HTTP_400_BAD_REQUEST)
        appointment.status = 'completed'
        appointment.save()
        notify_completed(appointment)
        return Response({'status': 'completed'})


def profile_data(user):
    data = {
        'username': user.username,
        'role': user.role,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'email': user.email,
        'phone': user.phone,
        'specialization': '',
    }
    doctor = Doctor.objects.filter(user=user).first()
    if doctor:
        data['specialization'] = doctor.specialization
    return data


class MeView(APIView):
    def get(self, request):
        return Response(profile_data(request.user))

    def patch(self, request):
        serializer = ProfileSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        if request.user.role == 'doctor' and 'specialization' in request.data:
            Doctor.objects.filter(user=request.user).update(
                specialization=request.data['specialization'])
        return Response(profile_data(request.user))


class ChangePasswordView(APIView):
    def post(self, request):
        old = request.data.get('old_password', '')
        new = request.data.get('new_password', '')
        if not request.user.check_password(old):
            return Response({'error': 'Current password is wrong'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            password_validation.validate_password(new, request.user)
        except DjangoValidationError as e:
            return Response({'error': ' '.join(e.messages)}, status=status.HTTP_400_BAD_REQUEST)
        request.user.set_password(new)
        request.user.save()
        return Response({'status': 'Password changed'})


class CreateSlotView(generics.CreateAPIView):
    serializer_class = SlotCreateSerializer

    def perform_create(self, serializer):
        if self.request.user.role != 'doctor':
            raise PermissionDenied('Only doctors can add slots')
        doctor = Doctor.objects.filter(user=self.request.user).first()
        if doctor is None:
            raise PermissionDenied('No doctor profile for this user')
        start = serializer.validated_data['start_time']
        if start < timezone.now():
            raise serializers.ValidationError('Choose a future time')
        if Slot.objects.filter(doctor=doctor, start_time=start).exists():
            raise serializers.ValidationError('You already have a slot at this time')
        serializer.save(doctor=doctor)


class CreateDoctorView(APIView):
    def post(self, request):
        if request.user.role != 'admin':
            return Response({'error': 'Only admin can add doctors'}, status=status.HTTP_403_FORBIDDEN)
        serializer = DoctorCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        doctor = serializer.save()
        return Response(DoctorSerializer(doctor).data, status=status.HTTP_201_CREATED)


class DoctorRegisterView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = DoctorRegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'status': 'Doctor account created'}, status=status.HTTP_201_CREATED)