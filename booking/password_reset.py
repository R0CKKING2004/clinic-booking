import secrets
from datetime import timedelta

from django.contrib.auth import password_validation
from django.contrib.auth.hashers import check_password, make_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User, PasswordOTP
from .notify import _send

OTP_MINUTES = 10
COOLDOWN_SECONDS = 60
MAX_ATTEMPTS = 5


ROLE_FOR_PORTAL = {'patient': 'patient', 'doctor': 'doctor', 'staff': 'doctor', 'admin': 'admin'}


def find_user(username, portal):
    username = str(username or '').strip()
    if not username:
        return None
    user = User.objects.filter(username=username).first()
    if user is None:
        return None
    if user.role != ROLE_FOR_PORTAL.get(portal):
        return None
    return user


def mask_email(email):
    name, _, domain = email.partition('@')
    return f"{name[:2]}{'*' * max(len(name) - 2, 3)}@{domain}"


class ForgotPasswordView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        user = find_user(request.data.get('username'), request.data.get('portal'))
        if user is None:
            return Response({'error': 'Username not found'}, status=status.HTTP_404_NOT_FOUND)
        if not user.email:
            return Response(
                {'error': 'No email address is saved for this account. Please contact the hospital admin.'},
                status=status.HTTP_400_BAD_REQUEST)

        last = PasswordOTP.objects.filter(user=user).order_by('-created_at').first()
        if last:
            waited = (timezone.now() - last.created_at).total_seconds()
            if waited < COOLDOWN_SECONDS:
                wait = int(COOLDOWN_SECONDS - waited) + 1
                return Response({'error': f'Please wait {wait} seconds before asking for a new code'},
                                status=status.HTTP_429_TOO_MANY_REQUESTS)

        code = f"{secrets.randbelow(1000000):06d}"
        PasswordOTP.objects.filter(user=user).delete()
        PasswordOTP.objects.create(user=user, code_hash=make_password(code))
        _send(user.email, 'Password reset code - Vairam Hospital',
              f'Hello {user.username},\n\nYour password reset code is: {code}\n\n'
              f'It is valid for {OTP_MINUTES} minutes. If you did not ask for this, ignore this email '
              f'and your password will stay the same.')
        return Response({'status': 'sent', 'email': mask_email(user.email)})


class ResetPasswordView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        user = find_user(request.data.get('username'), request.data.get('portal'))
        if user is None:
            return Response({'error': 'Username not found'}, status=status.HTTP_404_NOT_FOUND)

        otp = PasswordOTP.objects.filter(user=user).order_by('-created_at').first()
        if otp is None or timezone.now() - otp.created_at > timedelta(minutes=OTP_MINUTES):
            return Response({'error': 'This code has expired. Please request a new one.'},
                            status=status.HTTP_400_BAD_REQUEST)
        if otp.attempts >= MAX_ATTEMPTS:
            otp.delete()
            return Response({'error': 'Too many wrong attempts. Please request a new code.'},
                            status=status.HTTP_400_BAD_REQUEST)

        code = str(request.data.get('otp', '')).strip()
        if not check_password(code, otp.code_hash):
            otp.attempts += 1
            otp.save()
            left = MAX_ATTEMPTS - otp.attempts
            return Response({'error': f'Wrong code. {left} attempt(s) left.'},
                            status=status.HTTP_400_BAD_REQUEST)

        new_password = str(request.data.get('new_password', ''))
        try:
            password_validation.validate_password(new_password, user)
        except DjangoValidationError as e:
            return Response({'error': ' '.join(e.messages)}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new_password)
        user.save()
        PasswordOTP.objects.filter(user=user).delete()
        return Response({'status': 'Password changed'})
