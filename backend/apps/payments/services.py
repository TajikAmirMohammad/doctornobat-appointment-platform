import uuid
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError, PermissionDenied
from appointments.models import Appointment
from .models import Payment


class PaymentService:
    """
    Service layer simulating an Iranian payment gateway (e.g., Zarinpal Sandbox)
    and handling atomic payment verification.
    """

    @staticmethod
    @transaction.atomic
    def initiate_payment(user, appointment_id: int) -> dict:
        """
        Creates or retrieves a pending payment record for an appointment and generates a mock gateway URL.
        """
        try:
            appointment = Appointment.objects.select_related('doctor', 'patient').get(id=appointment_id)
        except Appointment.DoesNotExist:
            raise ValidationError({"error": "نوبت مورد نظر یافت نشد."})

        if appointment.patient != user:
            raise PermissionDenied("شما فقط مجاز به پرداخت نوبت‌های خود هستید.")

        if appointment.status == Appointment.Status.CANCELLED:
            raise ValidationError({"error": "امکان پرداخت برای نوبت لغو شده وجود ندارد."})

        if appointment.status == Appointment.Status.CONFIRMED:
            raise ValidationError({"error": "هزینه این نوبت قبلاً پرداخت و تایید شده است."})

        amount = appointment.doctor.consultation_fee

        payment, created = Payment.objects.get_or_create(
            appointment=appointment,
            defaults={
                'user': user,
                'amount': amount,
                'status': Payment.Status.PENDING,
            }
        )

        # If a previous payment attempt failed, regenerate a fresh authority
        if not created and payment.status == Payment.Status.FAILED:
            payment.authority = f"A0000{uuid.uuid4().hex[:16].upper()}"
            payment.status = Payment.Status.PENDING
            payment.amount = amount
            payment.save(update_fields=['authority', 'status', 'amount'])

        # Simulated Zarinpal Sandbox gateway URL
        gateway_url = f"https://sandbox.zarinpal.com/pg/StartPay/{payment.authority}"

        return {
            "payment_id": payment.id,
            "authority": payment.authority,
            "amount": payment.amount,
            "gateway_url": gateway_url,
        }

    @staticmethod
    @transaction.atomic
    def verify_payment(authority: str, status_param: str) -> Payment:
        """
        Verifies the payment callback from the gateway and confirms the linked appointment.
        """
        try:
            payment = Payment.objects.select_for_update().select_related('appointment').get(authority=authority)
        except Payment.DoesNotExist:
            raise ValidationError({"error": "تراکنش با این شناسه درگاه یافت نشد."})

        if payment.status == Payment.Status.SUCCESS:
            raise ValidationError({"error": "این تراکنش قبلاً تایید شده است."})

        if status_param.upper() != 'OK':
            payment.status = Payment.Status.FAILED
            payment.save(update_fields=['status'])
            raise ValidationError({"error": "پرداخت توسط کاربر لغو شد یا ناموفق بود."})

        # Mark payment as successful and generate bank reference ID
        payment.status = Payment.Status.SUCCESS
        payment.ref_id = str(uuid.uuid4().int)[:10]
        payment.paid_at = timezone.now()
        payment.save(update_fields=['status', 'ref_id', 'paid_at'])

        # Confirm the associated medical appointment
        appointment = payment.appointment
        appointment.status = Appointment.Status.CONFIRMED
        appointment.save(update_fields=['status', 'updated_at'])

        return payment