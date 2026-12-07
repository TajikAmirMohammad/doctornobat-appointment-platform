import uuid
from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError
from doctors.models import DoctorProfile


class TimeSlot(models.Model):
    """
    Represents an available time window defined by a doctor for patient bookings.
    """
    doctor = models.ForeignKey(
        DoctorProfile,
        on_delete=models.CASCADE,
        related_name='time_slots'
    )
    date = models.DateField(db_index=True)
    start_time = models.TimeField()
    end_time = models.TimeField()
    is_booked = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "بازه زمانی"
        verbose_name_plural = "بازه‌های زمانی"
        ordering = ['date', 'start_time']
        constraints = [
            models.UniqueConstraint(
                fields=['doctor', 'date', 'start_time'],
                name='unique_doctor_time_slot'
            )
        ]

    def clean(self):
        if self.start_time and self.end_time:
            if self.start_time >= self.end_time:
                raise ValidationError("ساعت پایان باید بعد از ساعت شروع باشد.")

            # Check for overlapping time slots for the same doctor on the same date
            overlapping_slots = TimeSlot.objects.filter(
                doctor=self.doctor,
                date=self.date,
                start_time__lt=self.end_time,
                end_time__gt=self.start_time
            )
            if self.pk:
                overlapping_slots = overlapping_slots.exclude(pk=self.pk)

            if overlapping_slots.exists():
                raise ValidationError("این بازه زمانی با بازه‌های زمانی ثبت‌شده قبلی شما هم‌پوشانی دارد.")

    def __str__(self):
        status = "رزرو شده" if self.is_booked else "آزاد"
        return f"{self.doctor} | {self.date} ({self.start_time} - {self.end_time}) [{status}]"


class Appointment(models.Model):
    """
    Represents a medical appointment booked by a patient for a specific time slot.
    """

    class Status(models.TextChoices):
        PENDING = 'PENDING', 'در انتظار تایید/پرداخت'
        CONFIRMED = 'CONFIRMED', 'تایید شده'
        COMPLETED = 'COMPLETED', 'انجام شده'
        CANCELLED = 'CANCELLED', 'لغو شده'

    tracking_code = models.CharField(
        max_length=12,
        unique=True,
        editable=False,
        db_index=True
    )
    patient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='appointments'
    )
    doctor = models.ForeignKey(
        DoctorProfile,
        on_delete=models.CASCADE,
        related_name='appointments'
    )
    time_slot = models.ForeignKey(
        TimeSlot,
        on_delete=models.PROTECT,
        related_name='appointments'
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True
    )
    patient_notes = models.TextField(blank=True, help_text="توضیحات یا علائم بیمار")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "نوبت پزشکی"
        verbose_name_plural = "نوبت‌های پزشکی"
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.tracking_code:
            self.tracking_code = uuid.uuid4().hex[:8].upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"نوبت {self.tracking_code} - بیمار: {self.patient.phone_number}"