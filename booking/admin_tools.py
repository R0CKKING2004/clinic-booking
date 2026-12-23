from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db.models import Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User, Doctor, Appointment
from .notify import notify_cancelled, notify_completed


def deny():
    return Response({'error': 'Admin only'}, status=status.HTTP_403_FORBIDDEN)


def total(queryset):
    return queryset.aggregate(t=Sum('amount'))['t'] or 0


class RevenueView(APIView):
    def get(self, request):
        if request.user.role != 'admin':
            return deny()
        today = timezone.localdate()
        paid = Appointment.objects.filter(status__in=['booked', 'completed'], amount__gt=0)
        cancelled = Appointment.objects.filter(status='cancelled', amount__gt=0)
        return Response({
            'total': total(paid),
            'today': total(paid.filter(created_at__date=today)),
            'month': total(paid.filter(created_at__year=today.year, created_at__month=today.month)),
            'paid_bookings': paid.count(),
            'cancelled_amount': total(cancelled),
        })


def clean_update(user, data, allowed):
    """Apply only allowed fields to a user. Returns an error text or None."""
    if 'email' in data:
        email = str(data['email']).strip()
        try:
            validate_email(email)
        except ValidationError:
            return 'Enter a valid email address'
        user.email = email
    for field in allowed:
        if field in data and field != 'email':
            setattr(user, field, str(data[field]).strip())
    user.save()
    return None


class DoctorListView(APIView):
    def get(self, request):
        if request.user.role != 'admin':
            return deny()
        rows = Doctor.objects.select_related('user').order_by('user__username')
        return Response([{
            'id': d.id, 'username': d.user.username,
            'first_name': d.user.first_name, 'last_name': d.user.last_name,
            'email': d.user.email, 'phone': d.user.phone,
            'specialization': d.specialization,
        } for d in rows])


class DoctorDetailView(APIView):
    def patch(self, request, pk):
        if request.user.role != 'admin':
            return deny()
        doctor = get_object_or_404(Doctor.objects.select_related('user'), pk=pk)
        if 'specialization' in request.data:
            spec = str(request.data['specialization']).strip()
            if not spec:
                return Response({'error': 'Specialization cannot be empty'}, status=status.HTTP_400_BAD_REQUEST)
            doctor.specialization = spec
            doctor.save()
        error = clean_update(doctor.user, request.data, ['first_name', 'last_name', 'phone'])
        if error:
            return Response({'error': error}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'status': 'updated'})


class PatientListView(APIView):
    def get(self, request):
        if request.user.role != 'admin':
            return deny()
        rows = User.objects.filter(role='patient').order_by('-date_joined')
        return Response([{
            'id': u.id, 'username': u.username,
            'first_name': u.first_name, 'last_name': u.last_name,
            'email': u.email, 'phone': u.phone,
        } for u in rows])


class PatientDetailView(APIView):
    def patch(self, request, pk):
        if request.user.role != 'admin':
            return deny()
        patient = get_object_or_404(User, pk=pk, role='patient')
        error = clean_update(patient, request.data, ['first_name', 'last_name', 'phone'])
        if error:
            return Response({'error': error}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'status': 'updated'})


class SetStatusView(APIView):
    def post(self, request, pk):
        appointment = get_object_or_404(
            Appointment.objects.select_related('slot', 'patient', 'slot__doctor__user'), pk=pk)
        user = request.user
        is_admin = user.role == 'admin'
        is_own_doctor = user.role == 'doctor' and appointment.slot.doctor.user == user
        if not (is_admin or is_own_doctor):
            return Response({'error': 'Not allowed'}, status=status.HTTP_403_FORBIDDEN)

        new = request.data.get('status')
        if new not in ('booked', 'cancelled', 'completed'):
            return Response({'error': 'Invalid status'}, status=status.HTTP_400_BAD_REQUEST)
        if new == appointment.status:
            return Response({'status': new})

        appointment.status = new
        appointment.save()
        slot = appointment.slot
        slot.is_booked = new != 'cancelled'
        slot.save()

        if new == 'cancelled':
            notify_cancelled(appointment, user)
        elif new == 'completed':
            notify_completed(appointment)
        return Response({'status': new})
