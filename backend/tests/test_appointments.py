from datetime import date, time, timedelta
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from doctors.models import Specialty, DoctorProfile
from appointments.models import TimeSlot, Appointment

User = get_user_model()


class AppointmentBookingFlowTests(APITestCase):
    """
    Automated test suite verifying core appointment booking rules, role restrictions,
    double-booking prevention, and slot release upon cancellation.
    """

    def setUp(self):
        self.specialty = Specialty.objects.create(
            name='قلب و عروق',
            slug='cardiology',
            description='تخصص بیماری‌های قلبی'
        )

        # Create Doctor User & Profile
        self.doctor_user = User.objects.create_user(
            phone_number='09121111111',
            password='Password123!',
            first_name='مهدی',
            last_name='صادقی',
            role='DOCTOR'
        )
        self.doctor_profile = DoctorProfile.objects.create(
            user=self.doctor_user,
            medical_council_code='123456',
            specialty=self.specialty,
            consultation_fee=250000,
            is_verified=True
        )

        # Create Two Patient Users
        self.patient_one = User.objects.create_user(
            phone_number='09191111111',
            password='Password123!',
            first_name='علی',
            last_name='محمدی',
            role='PATIENT'
        )
        self.patient_two = User.objects.create_user(
            phone_number='09192222222',
            password='Password123!',
            first_name='سارا',
            last_name='کریمی',
            role='PATIENT'
        )

        # Create Future Available TimeSlot
        self.slot = TimeSlot.objects.create(
            doctor=self.doctor_profile,
            date=date.today() + timedelta(days=2),
            start_time=time(10, 0),
            end_time=time(10, 30),
            is_booked=False
        )

        self.book_url = '/api/appointments/book/'

    def test_patient_can_book_available_slot(self):
        self.client.force_authenticate(user=self.patient_one)
        response = self.client.post(
            self.book_url,
            {'time_slot_id': self.slot.id, 'patient_notes': 'چکاپ دوره‌ای'},
            format='json'
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.slot.refresh_from_db()
        self.assertTrue(self.slot.is_booked)
        self.assertEqual(Appointment.objects.count(), 1)

    def test_cannot_double_book_same_slot(self):
        self.client.force_authenticate(user=self.patient_one)
        self.client.post(self.book_url, {'time_slot_id': self.slot.id}, format='json')

        # Second patient tries to book the exact same slot
        self.client.force_authenticate(user=self.patient_two)
        response = self.client.post(self.book_url, {'time_slot_id': self.slot.id}, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Appointment.objects.count(), 1)

    def test_doctor_cannot_book_appointment(self):
        self.client.force_authenticate(user=self.doctor_user)
        response = self.client.post(self.book_url, {'time_slot_id': self.slot.id}, format='json')

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.slot.refresh_from_db()
        self.assertFalse(self.slot.is_booked)

    def test_cancelling_appointment_frees_time_slot(self):
        self.client.force_authenticate(user=self.patient_one)
        book_res = self.client.post(self.book_url, {'time_slot_id': self.slot.id}, format='json')
        appointment_id = book_res.data['appointment']['id']

        cancel_url = f'/api/appointments/{appointment_id}/cancel/'
        cancel_res = self.client.post(cancel_url, format='json')

        self.assertEqual(cancel_res.status_code, status.HTTP_200_OK)
        self.slot.refresh_from_db()
        self.assertFalse(self.slot.is_booked)