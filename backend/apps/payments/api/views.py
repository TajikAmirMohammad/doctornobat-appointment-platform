from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema

from ..models import Payment
from ..services import PaymentService
from .serializers import (
    PaymentInitiateSerializer,
    PaymentVerifySerializer,
    PaymentDetailSerializer,
)


class PaymentInitiateGenericView(generics.GenericAPIView):
    """
    Starts a payment request for a pending appointment and returns a simulated gateway URL.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = PaymentInitiateSerializer

    @extend_schema(responses={200: dict})
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        payment_data = PaymentService.initiate_payment(
            user=request.user,
            appointment_id=serializer.validated_data['appointment_id']
        )

        return Response(
            {
                "message": "درخواست پرداخت ایجاد شد. به درگاه پرداخت هدایت شوید.",
                "payment": payment_data
            },
            status=status.HTTP_200_OK
        )


class PaymentVerifyGenericView(generics.GenericAPIView):
    """
    Verifies the simulated gateway callback and updates the appointment status to CONFIRMED.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = PaymentVerifySerializer

    @extend_schema(responses={200: PaymentDetailSerializer})
    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        payment = PaymentService.verify_payment(
            authority=serializer.validated_data['authority'],
            status_param=serializer.validated_data['status']
        )

        return Response(
            {
                "message": "پرداخت با موفقیت انجام شد و نوبت شما قطعی گردید.",
                "receipt": PaymentDetailSerializer(payment).data
            },
            status=status.HTTP_200_OK
        )


class MyPaymentsListGenericView(generics.ListAPIView):
    """
    Lists all payment transactions belonging to the authenticated user.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = PaymentDetailSerializer

    def get_queryset(self):
        return Payment.objects.filter(user=self.request.user).select_related('appointment')