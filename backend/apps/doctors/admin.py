from django.contrib import admin
from .models import Specialty, DoctorProfile, DoctorReview


@admin.register(Specialty)
class SpecialtyAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug')
    search_fields = ('name',)
    prepopulated_fields = {'slug': ('name',)}


@admin.register(DoctorProfile)
class DoctorProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'medical_council_code', 'specialty', 'consultation_fee', 'is_verified', 'created_at')
    list_filter = ('specialty', 'is_verified')
    search_fields = ('user__phone_number', 'user__last_name', 'medical_council_code')
    ordering = ('-created_at',)


@admin.register(DoctorReview)
class DoctorReviewAdmin(admin.ModelAdmin):
    list_display = ('doctor', 'patient', 'rating', 'is_approved', 'created_at')
    list_filter = ('rating', 'is_approved', 'created_at')
    search_fields = ('doctor__user__last_name', 'patient__phone_number', 'comment')