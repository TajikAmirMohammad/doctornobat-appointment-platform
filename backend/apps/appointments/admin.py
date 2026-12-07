from django.contrib import admin
from .models import TimeSlot, Appointment


@admin.register(TimeSlot)
class TimeSlotAdmin(admin.ModelAdmin):
    list_display = ('doctor', 'date', 'start_time', 'end_time', 'is_booked')
    list_filter = ('date', 'is_booked', 'doctor')
    search_fields = ('doctor__user__last_name', 'doctor__medical_council_code')
    ordering = ('date', 'start_time')


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ('tracking_code', 'patient', 'doctor', 'time_slot', 'status', 'created_at')
    list_filter = ('status', 'created_at')
    search_fields = ('tracking_code', 'patient__phone_number', 'doctor__user__last_name')
    readonly_fields = ('tracking_code', 'created_at', 'updated_at')