from django.shortcuts import render
from rest_framework import generics, status, serializers        # serializers is needed for ValidationError
from rest_framework.exceptions import PermissionDenied          # lets us reply "403 not allowed"
from .serializers import (SignupSerializer, DoctorSerializer, SlotSerializer,

                          AppointmentSerializer, SlotCreateSerializer)
from .notify import notify_booked, notify_cancelled, notify_completed
# Create your views here.
from django.utils import timezone                        # gives the current date and time
from rest_framework import generics                      # ready-made view classes
from rest_framework.permissions import AllowAny          # lets anyone use a view, even if logged out
from .models import User, Doctor, Slot
from .serializers import SignupSerializer, DoctorSerializer, SlotSerializer
from django.db import transaction                        # lets us run several database steps as one safe unit
from django.shortcuts import get_object_or_404           # finds an object, or sends a 404 "not found" reply
from django.utils import timezone
from rest_framework import generics, status              # status gives names for codes like 400 and 404
from rest_framework.permissions import AllowAny
from rest_framework.response import Response             # builds the reply we send back
from rest_framework.views import APIView                 # a basic view where we write the logic ourselves
from .models import User, Doctor, Slot, Appointment
from .serializers import (SignupSerializer, DoctorSerializer,
                          SlotSerializer,
                            AppointmentSerializer)
from .serializers import (SignupSerializer, DoctorSerializer, SlotSerializer,
                          AppointmentSerializer, SlotCreateSerializer, DoctorCreateSerializer)
from django.contrib.auth import password_validation                    # Django's password checker
from django.core.exceptions import ValidationError as DjangoValidationError   # the error that checker raises

class SignupView(generics.CreateAPIView):                # a view that only creates things
    queryset = User.objects.all()                        # the table it works with
    serializer_class = SignupSerializer                  # the serializer it uses
    permission_classes = [AllowAny]                      # new people aren't logged in yet, so allow everyone


class DoctorListView(generics.ListAPIView):              # a view that only lists things
    queryset = Doctor.objects.select_related('user')     # all doctors; select_related loads their user details in the same query, which is faster
    serializer_class = DoctorSerializer


class SlotListView(generics.ListAPIView):
    serializer_class = SlotSerializer

    def get_queryset(self):                              # decides which slots to show
        slots = Slot.objects.filter(is_booked=False, start_time__gte=timezone.now())  # not booked, and in the future
        slots = slots.order_by('start_time')             # earliest first
        doctor_id = self.request.query_params.get('doctor')   # reads ?doctor=1 from the URL
        if doctor_id:                                    # if a doctor was chosen...
            slots = slots.filter(doctor_id=doctor_id)    # ...show only that doctor's slots
        return slots
class BookAppointmentView(APIView):
    def post(self, request):                             # runs when React sends a POST request
        if request.user.role != 'patient':               # only patients can book
            return Response({'error': 'Only patients can book'}, status=status.HTTP_403_FORBIDDEN)

        with transaction.atomic():                       # all steps inside succeed together or none are saved
            slot = get_object_or_404(                    # find the slot the patient chose
                Slot.objects.select_for_update(),        # lock the row so two people can't book it at once
                id=request.data.get('slot_id'))          # slot_id comes from the data the patient sent
            if slot.is_booked or slot.start_time < timezone.now():   # already taken, or in the past
                return Response({'error': 'Slot not available'}, status=status.HTTP_400_BAD_REQUEST)

            Appointment.objects.filter(slot=slot, status='cancelled').delete()   # remove an old cancelled booking so this slot can be used again
            appointment = Appointment.objects.create(    # save the new booking
                patient=request.user,                    # the logged-in patient
                slot=slot,
                reason=request.data.get('reason', ''))   # the visit reason; empty if not sent
            slot.is_booked = True                        # mark the slot as taken
            slot.save()                                  # save that change
            notify_booked(appointment)             # send the confirmation after the booking is saved
        return Response(AppointmentSerializer(appointment).data, status=status.HTTP_201_CREATED)


class MyAppointmentsView(generics.ListAPIView):
    serializer_class = AppointmentSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == 'doctor':                        # a doctor sees bookings made with them
            return Appointment.objects.filter(slot__doctor__user=user).order_by('slot__start_time')
        if user.role == 'admin':                         # an admin sees every booking
            return Appointment.objects.all().order_by('slot__start_time')
        return Appointment.objects.filter(patient=user).order_by('slot__start_time')   # a patient sees only their own


class CancelAppointmentView(APIView):
    def post(self, request, pk):                         # pk is the appointment number from the URL
        appointment = get_object_or_404(Appointment, pk=pk)
        is_owner = appointment.patient == request.user               # did this patient book it?
        is_doctor = appointment.slot.doctor.user == request.user     # is this their appointment as the doctor?
        if not (is_owner or is_doctor):
            return Response({'error': 'Not allowed'}, status=status.HTTP_403_FORBIDDEN)
        if appointment.status != 'booked':               # only a booked appointment can be cancelled
            return Response({'error': 'Cannot cancel'}, status=status.HTTP_400_BAD_REQUEST)

        appointment.status = 'cancelled'
        appointment.save()
        appointment.slot.is_booked = False               # the slot becomes free again
        appointment.slot.save()
        notify_cancelled(appointment, request.user)
        return Response({'status': 'cancelled'})


class CompleteAppointmentView(APIView):
    def post(self, request, pk):
        appointment = get_object_or_404(Appointment, pk=pk, slot__doctor__user=request.user)   # only that appointment's own doctor can find it
        if appointment.status != 'booked':
            return Response({'error': 'Cannot complete'}, status=status.HTTP_400_BAD_REQUEST)
        appointment.status = 'completed'
        appointment.save()
        notify_completed(appointment)
        return Response({'status': 'completed'})
class MeView(APIView):
    def get(self, request):                                      # React calls this to learn who is logged in
        return Response({'username': request.user.username, 'role': request.user.role})


class CreateSlotView(generics.CreateAPIView):
    serializer_class = SlotCreateSerializer

    def perform_create(self, serializer):                        # runs just before the new slot is saved
        if self.request.user.role != 'doctor':                   # only doctors may add slots
            raise PermissionDenied('Only doctors can add slots')
        doctor = Doctor.objects.filter(user=self.request.user).first()   # find this user's doctor record
        if doctor is None:
            raise PermissionDenied('No doctor profile for this user')
        start = serializer.validated_data['start_time']          # the time the doctor typed
        if start < timezone.now():                               # no slots in the past
            raise serializers.ValidationError('Choose a future time')
        if Slot.objects.filter(doctor=doctor, start_time=start).exists():    # no duplicate times
            raise serializers.ValidationError('You already have a slot at this time')
        serializer.save(doctor=doctor)  
                                 # save the slot for this doctor
class CreateDoctorView(APIView):
    def post(self, request):
        if request.user.role != 'admin':                       # only the management (admin) can add doctors
            return Response({'error': 'Only admin can add doctors'}, status=status.HTTP_403_FORBIDDEN)
        serializer = DoctorCreateSerializer(data=request.data)  # read the form data
        serializer.is_valid(raise_exception=True)              # if something is wrong, reply 400 with the messages
        doctor = serializer.save()                             # create the user and the doctor
        return Response(DoctorSerializer(doctor).data, status=status.HTTP_201_CREATED)