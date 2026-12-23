from django.contrib.auth import password_validation
from django.db import transaction
from rest_framework import serializers
from .models import User, Doctor, Slot, Appointment, StaffID
from .tokens import token_info


class SignupSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'phone']
        extra_kwargs = {'password': {'write_only': True}}

    def validate_password(self, value):
        password_validation.validate_password(value)
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class DoctorSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='user.username')

    class Meta:
        model = Doctor
        fields = ['id', 'name', 'specialization']


class SlotSerializer(serializers.ModelSerializer):
    doctor_name = serializers.CharField(source='doctor.user.username', read_only=True)

    class Meta:
        model = Slot
        fields = ['id', 'doctor', 'doctor_name', 'start_time']


class AppointmentSerializer(serializers.ModelSerializer):
    doctor_name = serializers.CharField(source='slot.doctor.user.username', read_only=True)
    start_time = serializers.DateTimeField(source='slot.start_time', read_only=True)
    patient_name = serializers.CharField(source='patient.username', read_only=True)
    patient_email = serializers.CharField(source='patient.email', read_only=True)
    patient_phone = serializers.CharField(source='patient.phone', read_only=True)
    token = serializers.SerializerMethodField()
    ahead = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = ['id', 'doctor_name', 'patient_name', 'patient_email', 'patient_phone',
                  'start_time', 'reason', 'status', 'amount', 'payment_status', 'token', 'ahead']

    def get_token(self, obj):
        return token_info(obj)[0]

    def get_ahead(self, obj):
        return token_info(obj)[1]


class SlotCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Slot
        fields = ['id', 'start_time']


class DoctorCreateSerializer(serializers.Serializer):
    username = serializers.CharField()
    email = serializers.EmailField()
    phone = serializers.CharField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True)
    specialization = serializers.CharField()

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError('Username already taken')
        return value

    def validate_password(self, value):
        password_validation.validate_password(value)
        return value

    def create(self, data):
        specialization = data.pop('specialization')
        user = User.objects.create_user(role='doctor', **data)
        return Doctor.objects.create(user=user, specialization=specialization)


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['first_name', 'last_name', 'email', 'phone']


class DoctorRegisterSerializer(serializers.Serializer):
    staff_id = serializers.CharField()
    username = serializers.CharField()
    email = serializers.EmailField()
    phone = serializers.CharField(required=False, allow_blank=True)
    password = serializers.CharField(write_only=True)
    specialization = serializers.CharField()

    def validate_staff_id(self, value):
        value = value.strip()
        if not StaffID.objects.filter(staff_id__iexact=value, is_used=False).exists():
            raise serializers.ValidationError('Invalid or already used staff ID')
        return value

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError('Username already taken')
        return value

    def validate_password(self, value):
        password_validation.validate_password(value)
        return value

    def create(self, data):
        with transaction.atomic():
            record = StaffID.objects.select_for_update().filter(
                staff_id__iexact=data.pop('staff_id').strip(), is_used=False).first()
            if record is None:
                raise serializers.ValidationError({'staff_id': 'Invalid or already used staff ID'})
            specialization = data.pop('specialization')
            user = User.objects.create_user(role='doctor', **data)
            doctor = Doctor.objects.create(user=user, specialization=specialization)
            record.is_used = True
            record.used_by = user
            record.save()
        return doctor
