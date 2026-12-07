from datetime import date, time, timedelta
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User, OTPRequest
from doctors.models import Specialty, DoctorProfile
from appointments.models import TimeSlot, Appointment
from payments.models import Payment


class DocNobatCoreFlowTests(APITestCase):
    """
    Integration tests covering OTP login, double-booking prevention, and payment verification.
    """

    def setUp(self):
        # Create a verified doctor
        self.doctor_user = User.objects.create_user(phone_number="09120000001", role=User.Role.DOCTOR)
        self.specialty = Specialty.objects.create(name="قلب و عروق", slug="cardiology")
        self.doctor_profile = DoctorProfile.objects.create(
            user=self.doctor_user,
            medical_council_code="556677",
            specialty=self.specialty,
            consultation_fee=300000,
            is_verified=True
        )

        # Create an available time slot for tomorrow
        tomorrow = date.today() + timedelta(days=1)
        self.slot = TimeSlot.objects.create(
            doctor=self.doctor_profile,
            date=tomorrow,
            start_time=time(10, 0),
            end_time=time(10, 30),
            is_booked=False
        )

        # Create two patients
        self.patient_one = User.objects.create_user(phone_number="09120000002", role=User.Role.PATIENT)
        self.patient_two = User.objects.create_user(phone_number="09120000003", role=User.Role.PATIENT)

    def test_otp_authentication_flow(self):
        phone = self.patient_one.phone_number
        send_res = self.client.post(reverse('send-otp'), {'phone_number': phone})
        self.assertEqual(send_res.status_code, status.HTTP_200_OK)

        otp = OTPRequest.objects.filter(phone_number=phone).latest('created_at')
        verify_res = self.client.post(reverse('verify-otp'), {'phone_number': phone, 'code': otp.code})
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
        self.assertIn('access', verify_res.data['tokens'])

    def test_double_booking_prevention_and_payment_flow(self):
        # 1. Patient One books the slot
        self.client.force_authenticate(user=self.patient_one)
        book_res_1 = self.client.post(reverse('book-appointment'), {'time_slot_id': self.slot.id})
        self.assertEqual(book_res_1.status_code, status.HTTP_201_CREATED)
        appointment_id = book_res_1.data['appointment']['id']

        # 2. Patient Two attempts to book the exact same slot -> must fail
        self.client.force_authenticate(user=self.patient_two)
        book_res_2 = self.client.post(reverse('book-appointment'), {'time_slot_id': self.slot.id})
        self.assertEqual(book_res_2.status_code, status.HTTP_400_BAD_REQUEST)

        # 3. Patient One initiates and verifies payment
        self.client.force_authenticate(user=self.patient_one)
        pay_req = self.client.post(reverse('payment-request'), {'appointment_id': appointment_id})
        self.assertEqual(pay_req.status_code, status.HTTP_200_OK)
        authority = pay_req.data['payment']['authority']

        pay_verify = self.client.post(reverse('payment-verify'), {'authority': authority, 'status': 'OK'})
        self.assertEqual(pay_verify.status_code, status.HTTP_200_OK)

        # 4. Verify appointment status is now CONFIRMED
        appointment = Appointment.objects.get(id=appointment_id)
        self.assertEqual(appointment.status, Appointment.Status.CONFIRMED)
        self.assertTrue(Payment.objects.filter(authority=authority, status=Payment.Status.SUCCESS).exists())