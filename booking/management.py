from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User, Doctor, Appointment, StaffID

PREFIX = 'VH-DOC-'


def not_admin(request):
    return request.user.role != 'admin'


DENIED = Response({'error': 'Admin only'}, status=status.HTTP_403_FORBIDDEN)


def next_staff_id():
    numbers = []
    for value in StaffID.objects.filter(staff_id__istartswith=PREFIX).values_list('staff_id', flat=True):
        tail = value[len(PREFIX):]
        if tail.isdigit():
            numbers.append(int(tail))
    return f"{PREFIX}{(max(numbers) if numbers else 100) + 1}"


class StatsView(APIView):
    def get(self, request):
        if not_admin(request):
            return DENIED
        today = timezone.localdate()
        unassigned = Doctor.objects.filter(user__staff_record__isnull=True).select_related('user')
        return Response({
            'patients': User.objects.filter(role='patient').count(),
            'doctors': Doctor.objects.count(),
            'booked': Appointment.objects.filter(status='booked').count(),
            'today': Appointment.objects.filter(status='booked', slot__start_time__date=today).count(),
            'free_staff_ids': StaffID.objects.filter(is_used=False).count(),
            'unassigned_doctors': [
                {'id': d.id, 'name': d.user.username, 'specialization': d.specialization}
                for d in unassigned],
        })


class StaffIDListView(APIView):
    def get(self, request):
        if not_admin(request):
            return DENIED
        rows = StaffID.objects.order_by('-id')
        return Response([{
            'id': r.id, 'staff_id': r.staff_id, 'name': r.name, 'is_used': r.is_used,
            'used_by': r.used_by.username if r.used_by else '',
        } for r in rows])

    def post(self, request):
        if not_admin(request):
            return DENIED
        name = str(request.data.get('name', '')).strip()
        staff_id = str(request.data.get('staff_id', '')).strip() or next_staff_id()
        if StaffID.objects.filter(staff_id__iexact=staff_id).exists():
            return Response({'error': 'This staff ID already exists'}, status=status.HTTP_400_BAD_REQUEST)
        StaffID.objects.create(staff_id=staff_id, name=name)
        return Response({'status': 'added', 'staff_id': staff_id}, status=status.HTTP_201_CREATED)


class StaffIDDeleteView(APIView):
    def delete(self, request, pk):
        if not_admin(request):
            return DENIED
        record = StaffID.objects.filter(pk=pk).first()
        if record is None:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        if record.is_used:
            return Response({'error': 'This ID is already used by a doctor'}, status=status.HTTP_400_BAD_REQUEST)
        record.delete()
        return Response({'status': 'deleted'})


class StaffIDAssignView(APIView):
    def post(self, request, pk):
        if not_admin(request):
            return DENIED
        record = StaffID.objects.filter(pk=pk).first()
        if record is None:
            return Response({'error': 'Staff ID not found'}, status=status.HTTP_404_NOT_FOUND)
        if record.is_used:
            return Response({'error': 'This ID is already used'}, status=status.HTTP_400_BAD_REQUEST)
        doctor = Doctor.objects.select_related('user').filter(pk=request.data.get('doctor_id')).first()
        if doctor is None:
            return Response({'error': 'Doctor not found'}, status=status.HTTP_404_NOT_FOUND)
        if StaffID.objects.filter(used_by=doctor.user).exists():
            return Response({'error': 'This doctor already has a staff ID'}, status=status.HTTP_400_BAD_REQUEST)
        record.is_used = True
        record.used_by = doctor.user
        if not record.name:
            record.name = doctor.user.username
        record.save()
        return Response({'status': 'assigned'})


class PatientListView(APIView):
    def get(self, request):
        if not_admin(request):
            return DENIED
        rows = User.objects.filter(role='patient').order_by('-date_joined')
        return Response([{
            'id': u.id, 'username': u.username, 'email': u.email, 'phone': u.phone,
        } for u in rows])
