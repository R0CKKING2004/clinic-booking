from django.contrib.auth import password_validation
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .management import next_staff_id
from .models import User, Doctor, StaffID
from .notify import _send
from .views import MeView as BaseMeView, profile_data


def extras(user):
    record = StaffID.objects.filter(used_by=user).first()
    return {
        'must_change_password': user.must_change_password,
        'doctor_id': record.staff_id if record else '',
    }


class MeView(BaseMeView):
    def get(self, request):
        data = profile_data(request.user)
        data.update(extras(request.user))
        return Response(data)

    def patch(self, request):
        response = super().patch(request)
        response.data.update(extras(request.user))
        return response


class ChangePasswordView(APIView):
    def post(self, request):
        old = request.data.get('old_password', '')
        new = request.data.get('new_password', '')
        if not request.user.check_password(old):
            return Response({'error': 'Current password is wrong'}, status=status.HTTP_400_BAD_REQUEST)
        if new == old:
            return Response({'error': 'Choose a password different from the current one'},
                            status=status.HTTP_400_BAD_REQUEST)
        try:
            password_validation.validate_password(new, request.user)
        except DjangoValidationError as e:
            return Response({'error': ' '.join(e.messages)}, status=status.HTTP_400_BAD_REQUEST)
        request.user.set_password(new)
        request.user.must_change_password = False
        request.user.save()
        return Response({'status': 'Password changed'})


def admin_only(request):
    if request.user.role != 'admin':
        return Response({'error': 'Admin only'}, status=status.HTTP_403_FORBIDDEN)
    return None


class CreateDoctorView(APIView):
    def post(self, request):
        denied = admin_only(request)
        if denied:
            return denied
        name = str(request.data.get('name', '')).strip()
        email = str(request.data.get('email', '')).strip()
        phone = str(request.data.get('phone', '')).strip()
        specialization = str(request.data.get('specialization', '')).strip()
        if not name or not specialization:
            return Response({'error': 'Name and specialization are required'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            validate_email(email)
        except DjangoValidationError:
            return Response({'error': 'Enter a valid email address'}, status=status.HTTP_400_BAD_REQUEST)
        if User.objects.filter(username__iexact=name).exists():
            return Response({'error': 'A user with this name already exists. Add a surname or initial to the name.'},
                            status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            doctor_id = next_staff_id()
            user = User.objects.create_user(
                username=name, email=email, password=name, role='doctor',
                phone=phone, first_name=name, must_change_password=True)
            doctor = Doctor.objects.create(user=user, specialization=specialization)
            StaffID.objects.create(staff_id=doctor_id, name=name, is_used=True, used_by=user)

        _send(email, 'Your doctor account - Vairam Hospital',
              f'Hello Dr. {name},\n\nYour doctor account at Vairam Hospital is ready.\n'
              f'Doctor ID: {doctor_id}\n'
              f'You can log in with your Doctor ID or this email address.\n'
              f'Your temporary password is your full name, exactly as the hospital registered it: {name}\n'
              f'You will be asked to choose a new password the first time you log in.')
        return Response({
            'doctor_id': doctor_id, 'username': name, 'email': email,
            'temporary_password': name, 'specialization': doctor.specialization,
        }, status=status.HTTP_201_CREATED)


class DoctorListView(APIView):
    def get(self, request):
        denied = admin_only(request)
        if denied:
            return denied
        ids = {r.used_by_id: r.staff_id for r in StaffID.objects.filter(used_by__isnull=False)}
        rows = Doctor.objects.select_related('user').order_by('user__username')
        return Response([{
            'id': d.id, 'username': d.user.username,
            'first_name': d.user.first_name, 'last_name': d.user.last_name,
            'email': d.user.email, 'phone': d.user.phone,
            'specialization': d.specialization,
            'doctor_id': ids.get(d.user_id, ''),
        } for d in rows])


class AssignDoctorIDView(APIView):
    def post(self, request, pk):
        denied = admin_only(request)
        if denied:
            return denied
        doctor = get_object_or_404(Doctor.objects.select_related('user'), pk=pk)
        existing = StaffID.objects.filter(used_by=doctor.user).first()
        if existing:
            return Response({'doctor_id': existing.staff_id})
        with transaction.atomic():
            doctor_id = next_staff_id()
            StaffID.objects.create(staff_id=doctor_id, name=doctor.user.username, is_used=True, used_by=doctor.user)
        return Response({'doctor_id': doctor_id}, status=status.HTTP_201_CREATED)
