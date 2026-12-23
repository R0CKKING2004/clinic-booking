from django.test import TestCase

# Create your tests here.
from datetime import timedelta                        # lets us say "1 day from now"
from django.utils import timezone                     # gives the current date and time
from rest_framework.test import APITestCase           # a test class that can call our API
from .models import User, Doctor, Slot                # the tables we need


class BookingTests(APITestCase):
    def setUp(self):                                  # runs before EVERY test to prepare fresh data
        doctor_user = User.objects.create_user('doc', password='pass12345', role='doctor')   # a doctor login
        self.doctor = Doctor.objects.create(user=doctor_user, specialization='Dentist')      # the doctor profile
        self.slot = Slot.objects.create(              # one free slot, tomorrow
            doctor=self.doctor, start_time=timezone.now() + timedelta(days=1))
        self.patient = User.objects.create_user('pat', password='pass12345', email='p@test.com')   # a patient (role defaults to patient)
        self.other = User.objects.create_user('pat2', password='pass12345')                        # a second patient

    def test_patient_can_book(self):                  # every test method name starts with test_
        self.client.force_authenticate(self.patient)  # pretend this patient is logged in
        res = self.client.post('/api/book/', {'slot_id': self.slot.id, 'reason': 'Pain'})   # send a booking request
        self.assertEqual(res.status_code, 201)        # we expect "201 Created"
        self.slot.refresh_from_db()                   # reload the slot from the database
        self.assertTrue(self.slot.is_booked)          # it should now be marked as booked

    def test_cannot_double_book(self):
        self.client.force_authenticate(self.patient)
        self.client.post('/api/book/', {'slot_id': self.slot.id})           # first patient books it
        self.client.force_authenticate(self.other)                          # switch to the second patient
        res = self.client.post('/api/book/', {'slot_id': self.slot.id})     # try the same slot
        self.assertEqual(res.status_code, 400)        # we expect "400 Bad Request"

    def test_doctor_cannot_book(self):
        self.client.force_authenticate(self.doctor.user)
        res = self.client.post('/api/book/', {'slot_id': self.slot.id})
        self.assertEqual(res.status_code, 403)        # we expect "403 Not allowed"

    def test_logged_out_user_refused(self):
        res = self.client.get('/api/appointments/')   # no login at all
        self.assertIn(res.status_code, [401, 403])    # either "not logged in" code is finepython manage.py test