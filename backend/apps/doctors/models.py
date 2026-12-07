from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator


class Specialty(models.Model):
    """
    Medical specialization category (e.g., Cardiology, Dermatology).
    """
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=100, unique=True, allow_unicode=True)
    description = models.TextField(blank=True)

    class Meta:
        verbose_name = "تخصص"
        verbose_name_plural = "تخصص‌ها"

    def __str__(self):
        return self.name


class DoctorProfile(models.Model):
    """
    Extended profile for users with the DOCTOR role, storing medical credentials and clinic details.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='doctor_profile'
    )
    medical_council_code = models.CharField(
        max_length=20,
        unique=True,
        help_text="شماره نظام پزشکی"
    )
    specialty = models.ForeignKey(
        Specialty,
        on_delete=models.PROTECT,
        related_name='doctors'
    )
    avatar = models.ImageField(
        upload_to='doctors/avatars/',
        blank=True,
        null=True,
        help_text="تصویر پروفایل پزشک"
    )
    bio = models.TextField(blank=True)
    consultation_fee = models.PositiveIntegerField(
        help_text="تعرفه ویزیت به تومان"
    )
    clinic_address = models.CharField(max_length=255, blank=True)
    clinic_phone = models.CharField(max_length=20, blank=True)
    is_verified = models.BooleanField(
        default=False,
        help_text="تایید شده توسط مدیریت سامانه"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "پروفایل پزشک"
        verbose_name_plural = "پروفایل پزشکان"

    def __str__(self):
        full_name = self.user.get_full_name() or self.user.phone_number
        return f"دکتر {full_name} ({self.specialty.name})"


class DoctorReview(models.Model):
    """
    Patient review and star rating (1 to 5) submitted after a completed appointment.
    """
    doctor = models.ForeignKey(
        DoctorProfile,
        on_delete=models.CASCADE,
        related_name='reviews'
    )
    patient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='doctor_reviews'
    )
    appointment = models.OneToOneField(
        'appointments.Appointment',
        on_delete=models.CASCADE,
        related_name='review'
    )
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)],
        help_text="امتیاز از ۱ تا ۵"
    )
    comment = models.TextField(blank=True, help_text="دیدگاه بیمار درباره تجربه ویزیت")
    is_approved = models.BooleanField(default=True, help_text="تایید نمایش نظر")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "نظر و امتیاز"
        verbose_name_plural = "نظرات و امتیازات"
        ordering = ['-created_at']

    def __str__(self):
        return f"امتیاز {self.rating} برای {self.doctor} توسط {self.patient.phone_number}"