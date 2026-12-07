from django.contrib import admin
from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('authority', 'user', 'appointment', 'amount', 'status', 'ref_id', 'created_at')
    list_filter = ('status', 'created_at')
    search_fields = ('authority', 'ref_id', 'user__phone_number', 'appointment__tracking_code')
    readonly_fields = ('authority', 'ref_id', 'created_at', 'paid_at')