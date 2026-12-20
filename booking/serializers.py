from rest_framework import serializers
from django.contrib.auth import password_validation   # Django's built-in password checker
from .models import User, Doctor, Slot, Appointment

from .serializers import (SignupSerializer, DoctorSerializer, SlotSerializer,
                          AppointmentSerializer, SlotCreateSerializer,
                          DoctorCreateSerializer, ProfileSerializer)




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
        fields = ['id', 'start_time'] 
    # a doctor only sends the time; we fill in the doctor ourselves
class DoctorCreateSerializer(serializers.Serializer):          # a plain serializer: we choose the fields ourselves
    username = serializers.CharField()                         # the doctor's login name
    email = serializers.EmailField()
    phone = serializers.CharField(required=False, allow_blank=True)   # optional
    password = serializers.CharField(write_only=True)          # accepted, but never sent back
    specialization = serializers.CharField()                   # e.g. Dentist

    def validate_username(self, value):                        # runs automatically for the username field
        if User.objects.filter(username=value).exists():       # is the name already used?
            raise serializers.ValidationError('Username already taken')
        return value

    def validate_password(self, value):
        password_validation.validate_password(value)          # rejects short or very common passwords
        return value

    def create(self, data):                                    # runs when serializer.save() is called
        specialization = data.pop('specialization')            # take specialization out, because User has no such field
        user = User.objects.create_user(role='doctor', **data) # make the login, with the role set to doctor
        return Doctor.objects.create(user=user, specialization=specialization)   # make the doctor profile
class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['first_name', 'last_name', 'email', 'phone']   # only these can be changed; username and role are not in the list, so nobody can edit them