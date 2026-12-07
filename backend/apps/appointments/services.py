from datetime import datetime, timedelta
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from .models import TimeSlot, Appointment


class AppointmentService:
    """
    Service layer handling atomic appointment booking, cancellation, completion, and bulk slot generation.
    """

    @staticmethod
    @transaction.atomic
    def generate_bulk_slots(doctor, date, start_time, end_time, duration_minutes: int) -> list[TimeSlot]:
        """
        Generates multiple non-overlapping TimeSlot objects within a given shift window.
        """
        if date < timezone.localdate():
            raise ValidationError({"date": "تاریخ نمی‌تواند در گذشته باشد."})

        if start_time >= end_time:
            raise ValidationError({"end_time": "ساعت پایان شیفت باید بعد از ساعت شروع باشد."})

        if duration_minutes < 5 or duration_minutes > 240:
            raise ValidationError({"duration_minutes": "مدت زمان هر ویزیت باید بین ۵ تا ۲۴۰ دقیقه باشد."})

        # Ensure the entire shift window does not overlap with existing slots
        has_overlap = TimeSlot.objects.filter(
            doctor=doctor,
            date=date,
            start_time__lt=end_time,
            end_time__gt=start_time
        ).exists()

        if has_overlap:
            raise ValidationError({"error": "بازه زمانی انتخاب‌شده با اسلات‌های ثبت‌شده قبلی شما هم‌پوشانی دارد."})

        current_dt = datetime.combine(date, start_time)
        end_dt = datetime.combine(date, end_time)
        delta = timedelta(minutes=duration_minutes)

        slots_to_create = []
        while current_dt + delta <= end_dt:
            slot_start = current_dt.time()
            slot_end = (current_dt + delta).time()
            slots_to_create.append(
                TimeSlot(
                    doctor=doctor,
                    date=date,
                    start_time=slot_start,
                    end_time=slot_end,
                    is_booked=False
                )
            )
            current_dt += delta

        if not slots_to_create:
            raise ValidationError({"error": "مدت زمان شیفت برای ایجاد حتی یک نوبت کافی نیست."})

        return TimeSlot.objects.bulk_create(slots_to_create)

    @staticmethod
    @transaction.atomic
    def book_appointment(patient, time_slot_id: int, patient_notes: str = "") -> Appointment:
        """
        Locks the target TimeSlot row to prevent double-booking and creates a pending Appointment.
        """
        try:
            time_slot = TimeSlot.objects.select_for_update().select_related('doctor').get(id=time_slot_id)
        except TimeSlot.DoesNotExist:
            raise ValidationError({"error": "بازه زمانی انتخاب شده یافت نشد."})

        if not time_slot.doctor.is_verified:
            raise ValidationError({"error": "امکان رزرو نوبت برای این پزشک در حال حاضر وجود ندارد."})

        if time_slot.is_booked:
            raise ValidationError({"error": "متأسفانه این بازه زمانی لحظاتی پیش توسط بیمار دیگری رزرو شد."})

        if time_slot.date < timezone.localdate():
            raise ValidationError({"error": "امکان رزرو نوبت برای تاریخ‌های گذشته وجود ندارد."})

        if time_slot.doctor.user == patient:
            raise ValidationError({"error": "پزشک نمی‌تواند برای خودش نوبت رزرو کند."})

        time_slot.is_booked = True
        time_slot.save(update_fields=['is_booked'])

        appointment = Appointment.objects.create(
            patient=patient,
            doctor=time_slot.doctor,
            time_slot=time_slot,
            status=Appointment.Status.PENDING,
            patient_notes=patient_notes
        )
        return appointment

    @staticmethod
    @transaction.atomic
    def cancel_appointment(appointment: Appointment) -> Appointment:
        """
        Cancels an active appointment and releases the associated TimeSlot back to available pool.
        """
        if appointment.status == Appointment.Status.CANCELLED:
            raise ValidationError({"error": "این نوبت قبلاً لغو شده است."})

        if appointment.status == Appointment.Status.COMPLETED:
            raise ValidationError({"error": "نوبت‌های انجام شده قابل لغو نیستند."})

        appointment.status = Appointment.Status.CANCELLED
        appointment.save(update_fields=['status', 'updated_at'])

        time_slot = TimeSlot.objects.select_for_update().get(id=appointment.time_slot.id)
        time_slot.is_booked = False
        time_slot.save(update_fields=['is_booked'])

        return appointment

    @staticmethod
    @transaction.atomic
    def complete_appointment(appointment: Appointment) -> Appointment:
        """
        Marks a confirmed appointment as completed by the doctor after the visit.
        """
        if appointment.status == Appointment.Status.COMPLETED:
            raise ValidationError({"error": "این نوبت قبلاً به عنوان انجام‌شده ثبت شده است."})

        if appointment.status != Appointment.Status.CONFIRMED:
            raise ValidationError({"error": "فقط نوبت‌های پرداخت و تایید شده را می‌توان به وضعیت انجام‌شده تغییر داد."})

        appointment.status = Appointment.Status.COMPLETED
        appointment.save(update_fields=['status', 'updated_at'])
        return appointment