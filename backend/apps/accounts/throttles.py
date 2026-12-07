from rest_framework.throttling import AnonRateThrottle


class OTPSendRateThrottle(AnonRateThrottle):
    """
    Limits OTP SMS requests to prevent abuse and SMS bombing.
    """
    scope = 'otp_send'