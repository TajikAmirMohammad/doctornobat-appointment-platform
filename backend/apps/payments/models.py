import uuid
from django.db import models
from django.conf import settings
from appointments.models import Appointment


class Payment(models.Model):
    """
    Stores payment transaction records linked to medical appointments.
    """

    class Status(models.TextChoices):
        PENDING = 'PENDING', 'در انتظار پرداخت'
        SUCCESS = 'SUCCESS', 'پرداخت موفق'
        FAILED = 'FAILED', 'پرداخت ناموفق'

    appointment = models.OneToOneField(
        Appointment,
        on_delete=models.PROTECT,
        related_name='payment'
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='payments'
    )
    amount = models.PositiveIntegerField(help_text="مبلغ قابل پرداخت به تومان")
    authority = models.CharField(
        max_length=64,
        unique=True,
        editable=False,
        db_index=True,
        help_text="شناسه یکتای تراکنش درگاه پرداخت"
    )
    ref_id = models.CharField(
        max_length=64,
        blank=True,
        null=True,
        help_text="شماره پیگیری بانکی پس از پرداخت موفق"
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    paid_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        verbose_name = "تراکنش مالی"
        verbose_name_plural = "تراکنش‌های مالی"
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.authority:
            self.authority = f"A0000{uuid.uuid4().hex[:16].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"تراکنش {self.authority} - مبلغ: {self.amount} تومان [{self.get_status_display()}]"