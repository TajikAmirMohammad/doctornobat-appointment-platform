from django.urls import path
from .views import (
    PaymentInitiateGenericView,
    PaymentVerifyGenericView,
    MyPaymentsListGenericView,
)

urlpatterns = [
    path('request/', PaymentInitiateGenericView.as_view(), name='payment-request'),
    path('verify/', PaymentVerifyGenericView.as_view(), name='payment-verify'),
    path('my/', MyPaymentsListGenericView.as_view(), name='my-payments'),
]