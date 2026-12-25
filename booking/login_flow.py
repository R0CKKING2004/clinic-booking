import secrets
from datetime import timedelta

from django.contrib.auth import password_validation  # noqa: F401
from django.contrib.auth.hashers import check_password, make_password
from django.contrib.auth.models import update_last_login
from django.core import signing
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .identity import resolve_user
from .models import User, LoginOTP
from .notify import _send
from .password_reset import mask_email

OTP_MINUTES = 10
COOLDOWN_SECONDS = 30
MAX_ATTEMPTS = 5
SALT = 'admin-login'


def tokens_for(user):
    refresh = RefreshToken.for_user(user)
    update_last_login(None, user)
    return {
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'role': user.role,
        'must_change_password': user.must_change_password,
    }


def send_admin_otp(user):
    if not user.email:
        return Response(
            {'error': 'No email address is saved for this admin account. Add one in the Django admin first.'},
            status=status.HTTP_400_BAD_REQUEST)
    last = LoginOTP.objects.filter(user=user).order_by('-created_at').first()
    if last:
        waited = (timezone.now() - last.created_at).total_seconds()
        if waited < COOLDOWN_SECONDS:
            wait = int(COOLDOWN_SECONDS - waited) + 1
            return Response({'error': f'Please wait {wait} seconds before asking for a new code'},
                            status=status.HTTP_429_TOO_MANY_REQUESTS)
    code = f"{secrets.randbelow(1000000):06d}"
    LoginOTP.objects.filter(user=user).delete()
    LoginOTP.objects.create(user=user, code_hash=make_password(code))
    _send(user.email, 'Admin login code - Vairam Hospital',
          f'Hello {user.username},\n\nYour admin login code is: {code}\n\n'
          f'It is valid for {OTP_MINUTES} minutes. If you did not try to log in, change your password now.')
    return Response({
        'otp_required': True,
        'challenge': signing.dumps({'uid': user.id}, salt=SALT),
        'email': mask_email(user.email),
    })


def user_from_challenge(challenge):
    try:
        data = signing.loads(str(challenge or ''), salt=SALT, max_age=OTP_MINUTES * 60)
    except signing.BadSignature:
        return None
    return User.objects.filter(pk=data.get('uid'), role='admin', is_active=True).first()


class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        user = resolve_user(request.data.get('username'))
        password = str(request.data.get('password', ''))
        if user is None or not user.is_active or not user.check_password(password):
            return Response({'detail': 'No active account found with the given credentials'},
                            status=status.HTTP_401_UNAUTHORIZED)
        portal = request.data.get('portal')
        if portal == 'patient' and user.role != 'patient':
            return Response({'error': 'This is a staff account. Please use the Staff / Doctor login.'},
                            status=status.HTTP_403_FORBIDDEN)
        if portal == 'staff' and user.role == 'patient':
            return Response({'error': 'This is a patient account. Please use the Patient login.'},
                            status=status.HTTP_403_FORBIDDEN)
        if user.role == 'admin':
            return send_admin_otp(user)
        return Response(tokens_for(user))


class VerifyLoginOTPView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        user = user_from_challenge(request.data.get('challenge'))
        if user is None:
            return Response({'error': 'This login session expired. Please log in again.'},
                            status=status.HTTP_400_BAD_REQUEST)
        otp = LoginOTP.objects.filter(user=user).order_by('-created_at').first()
        if otp is None or timezone.now() - otp.created_at > timedelta(minutes=OTP_MINUTES):
            return Response({'error': 'This code has expired. Please ask for a new one.'},
                            status=status.HTTP_400_BAD_REQUEST)
        if otp.attempts >= MAX_ATTEMPTS:
            otp.delete()
            return Response({'error': 'Too many wrong attempts. Please log in again.'},
                            status=status.HTTP_400_BAD_REQUEST)
        code = str(request.data.get('otp', '')).strip()
        if not check_password(code, otp.code_hash):
            otp.attempts += 1
            otp.save()
            left = MAX_ATTEMPTS - otp.attempts
            return Response({'error': f'Wrong code. {left} attempt(s) left.'},
                            status=status.HTTP_400_BAD_REQUEST)
        LoginOTP.objects.filter(user=user).delete()
        return Response(tokens_for(user))


class ResendLoginOTPView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        user = user_from_challenge(request.data.get('challenge'))
        if user is None:
            return Response({'error': 'This login session expired. Please log in again.'},
                            status=status.HTTP_400_BAD_REQUEST)
        return send_admin_otp(user)
