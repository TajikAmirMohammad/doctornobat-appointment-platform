from rest_framework import serializers
from ..models import Payment


class PaymentInitiateSerializer(serializers.Serializer):
    """
    Validates appointment ID submitted to start a payment session.
    """
    appointment_id = serializers.IntegerField()


class PaymentVerifySerializer(serializers.Serializer):
    """
    Validates callback parameters returned from the payment gateway.
    """
    authority = serializers.CharField(max_length=64)
    status = serializers.ChoiceField(
        choices=['OK', 'NOK'],
        help_text="وضعیت بازگشتی از درگاه: OK برای موفق و NOK برای ناموفق"
    )


class PaymentDetailSerializer(serializers.ModelSerializer):
    """
    Serializes payment transaction details for receipts and user history.
    """
    appointment_tracking_code = serializers.CharField(source='appointment.tracking_code', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Payment
        fields = (
            'id',
            'appointment',
            'appointment_tracking_code',
            'amount',
            'authority',
            'ref_id',
            'status',
            'status_display',
            'created_at',
            'paid_at',
        )