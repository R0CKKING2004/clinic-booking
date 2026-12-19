from rest_framework import serializers
from django.contrib.auth import password_validation   # Django's built-in password checker
from .models import User, Doctor, Slot, Appointment

class SignupSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[password_validation.validate_password])

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'phone']
        extra_kwargs = {'password': {'write_only': True}}
    def validate_password(self, value):                  # runs automatically when a password is sent
        password_validation.validate_password(value)     # rejects very short or very common passwords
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
    doctor_name = serializers.CharField(source='slot.doctor.user.username', read_only=True)  # the doctor's name, taken from the slot
    start_time = serializers.DateTimeField(source='slot.start_time', read_only=True)         # the appointment time, taken from the slot
    patient_name = serializers.CharField(source='patient.username', read_only=True)          # who booked it

    class Meta:
        model = Appointment
        fields = ['id', 'doctor_name', 'patient_name', 'start_time', 'reason', 'status']
class SlotCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Slot
        fields = ['id', 'start_time']     # a doctor only sends the time; we fill in the doctor ourselves