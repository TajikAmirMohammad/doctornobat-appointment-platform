import random
from .models import OTPRequest, User


class AuthService:
    """
    Service layer encapsulating OTP generation, SMS simulation, and user verification.
    """

    @staticmethod
    def generate_and_send_otp(phone_number: str) -> str:
        """
        Invalidates previous active codes, generates a new 5-digit OTP, and prints it to console.
        """
        OTPRequest.objects.filter(phone_number=phone_number, is_used=False).update(is_used=True)

        generated_code = str(random.randint(10000, 99999))

        OTPRequest.objects.create(
            phone_number=phone_number,
            code=generated_code
        )

        # Simulate SMS dispatch in terminal
        print("\n=============================")
        print(" [SMS SIMULATOR] DocNobat")
        print(f" Target: {phone_number}")
        print(f" Code: {generated_code}")
        print(" Valid for: 2 minutes")
        print("=============================\n")

        return generated_code

    @staticmethod
    def verify_otp_and_get_user(phone_number: str, code: str):
        """
        Validates the submitted OTP and retrieves an EXISTING active User instance.
        Does NOT auto-create new users.
        """
        otp_entry = OTPRequest.objects.filter(
            phone_number=phone_number,
            code=code,
            is_used=False
        ).order_by('-created_at').first()

        if not otp_entry or otp_entry.is_expired():
            return None

        user = User.objects.filter(phone_number=phone_number, is_active=True).first()
        if not user:
            return None

        otp_entry.is_used = True
        otp_entry.save(update_fields=['is_used'])

        return user