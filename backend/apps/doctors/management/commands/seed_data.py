import io
import urllib.request
from datetime import timedelta, time
from PIL import Image, ImageDraw
from django.core.management.base import BaseCommand
from django.core.files.base import ContentFile
from django.utils import timezone
from django.db import transaction

from accounts.models import User, OTPRequest
from doctors.models import Specialty, DoctorProfile, DoctorReview
from appointments.models import TimeSlot, Appointment
from payments.models import Payment


class Command(BaseCommand):
    help = 'Clears existing demo data and seeds realistic Persian medical data with doctor avatars.'

    def generate_fallback_avatar(self, bg_color=(37, 99, 235)):
        """
        Generates a clean 400x400 medical-themed avatar image locally using Pillow.
        """
        img = Image.new('RGB', (400, 400), color=bg_color)
        draw = ImageDraw.Draw(img)
        draw.ellipse((110, 80, 290, 260), fill=(255, 255, 255))
        draw.ellipse((70, 275, 330, 440), fill=(255, 255, 255))
        buffer = io.BytesIO()
        img.save(buffer, format='JPEG', quality=90)
        return buffer.getvalue()

    def fetch_avatar_bytes(self, url, fallback_color=(37, 99, 235)):
        """
        Downloads real portrait photo; falls back to a clean local Pillow avatar if offline.
        """
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=10) as response:
                data = response.read()
                if len(data) > 1000:
                    return data
        except Exception as e:
            self.stdout.write(self.style.WARNING(f'دانلود تصویر ناموفق بود ({e})، استفاده از تصویر جایگزین...'))
        return self.generate_fallback_avatar(fallback_color)

    @transaction.atomic
    def handle(self, *args, **options):
        self.stdout.write(self.style.WARNING('در حال پاک‌سازی داده‌های قبلی...'))

        DoctorReview.objects.all().delete()
        Payment.objects.all().delete()
        Appointment.objects.all().delete()
        TimeSlot.objects.all().delete()
        DoctorProfile.objects.all().delete()
        Specialty.objects.all().delete()
        OTPRequest.objects.all().delete()
        User.objects.filter(is_superuser=False).delete()

        self.stdout.write(self.style.SUCCESS('داده‌های قبلی با موفقیت حذف شدند.'))
        self.stdout.write(self.style.WARNING('در حال ایجاد تخصص‌ها، پزشکان، تصاویر و نوبت‌ها...'))

        specialties_data = [
            {
                'name': 'قلب و عروق',
                'slug': 'cardiology',
                'description': 'تشخیص و درمان بیماری‌های قلبی، فشار خون و اکوکاردیوگرافی',
            },
            {
                'name': 'مغز و اعصاب',
                'slug': 'neurology',
                'description': 'درمان میگرن، اختلالات خواب، صرع و بیماری‌های سیستم عصبی',
            },
            {
                'name': 'اطفال و کودکان',
                'slug': 'pediatrics',
                'description': 'مراقبت‌های رشد، تغذیه، واکسیناسیون و بیماری‌های کودکان',
            },
            {
                'name': 'پوست، مو و زیبایی',
                'slug': 'dermatology',
                'description': 'درمان بیماری‌های پوستی، لیزر درمانی و جوان‌سازی پوست',
            },
            {
                'name': 'داخلی و گوارش',
                'slug': 'internal-medicine',
                'description': 'تشخیص و درمان بیماری‌های گوارشی، کبد، دیابت و تیروئید',
            },
        ]

        specialties = {}
        for item in specialties_data:
            spec = Specialty.objects.create(**item)
            specialties[item['slug']] = spec

        doctors_data = [
            {
                'phone': '09121111111',
                'first_name': 'سارا',
                'last_name': 'احمدی',
                'specialty_slug': 'cardiology',
                'code': '114892',
                'fee': 450000,
                'address': 'تهران، خیابان ولیعصر، بالاتر از پارک ساعی، ساختمان پزشکان نگین، طبقه ۴',
                'clinic_phone': '02188776655',
                'bio': 'فوق تخصص بیماری‌های قلب و عروق و فلوشیپ اکوکاردیوگرافی با بیش از ۱۲ سال سابقه بالینی و عضو انجمن قلب ایران.',
                'avatar_url': 'https://randomuser.me/api/portraits/women/44.jpg',
                'fallback_color': (37, 99, 235),
            },
            {
                'phone': '09122222222',
                'first_name': 'امیرحسین',
                'last_name': 'کاظمی',
                'specialty_slug': 'neurology',
                'code': '109431',
                'fee': 520000,
                'address': 'تهران، سعادت‌آباد، میدان کاج، سرو شرقی، پلاک ۴۲، واحد ۱۰',
                'clinic_phone': '02122334455',
                'bio': 'متخصص مغز و اعصاب (نورولوژی)، دارای بورد تخصصی از دانشگاه علوم پزشکی تهران، متخصص درمان سردردهای میگرنی و نوار مغز.',
                'avatar_url': 'https://randomuser.me/api/portraits/men/32.jpg',
                'fallback_color': (14, 116, 144),
            },
            {
                'phone': '09123333333',
                'first_name': 'نیلوفر',
                'last_name': 'رادمنش',
                'specialty_slug': 'pediatrics',
                'code': '128745',
                'fee': 380000,
                'address': 'تهران، شریعتی، بالاتر از میرداماد، کوچه زیبا، پلاک ۱۸',
                'clinic_phone': '02122889900',
                'bio': 'متخصص بیماری‌های کودکان و نوزادان، مشاور تغذیه و پایش رشد و تکامل کودکان با رویکرد بدون استرس برای کودک.',
                'avatar_url': 'https://randomuser.me/api/portraits/women/68.jpg',
                'fallback_color': (79, 70, 229),
            },
            {
                'phone': '09124444444',
                'first_name': 'کیانوش',
                'last_name': 'فرهادی',
                'specialty_slug': 'dermatology',
                'code': '119023',
                'fee': 490000,
                'address': 'تهران، زعفرانیه، خیابان مقدس اردبیلی، مجتمع تجاری اداری پالادیوم، طبقه ۶',
                'clinic_phone': '02126201122',
                'bio': 'متخصص پوست، مو و زیبایی و جراحی‌های سرپایی پوست، دارای گواهینامه بین‌المللی درماتوسکوپی و لیزر.',
                'avatar_url': 'https://randomuser.me/api/portraits/men/75.jpg',
                'fallback_color': (2, 132, 199),
            },
            {
                'phone': '09125555555',
                'first_name': 'مهدی',
                'last_name': 'صادقی',
                'specialty_slug': 'internal-medicine',
                'code': '104512',
                'fee': 350000,
                'address': 'تهران، شهرک غرب، بلوار دادمان، تقاطع فخار مقدم، کلینیک تخصصی مهر',
                'clinic_phone': '02188091234',
                'bio': 'متخصص بیماری‌های داخلی، گوارش، کبد و غدد درون‌ریز با تمرکز بر کنترل دیابت و بیماری‌های متابولیک.',
                'avatar_url': 'https://randomuser.me/api/portraits/men/46.jpg',
                'fallback_color': (15, 118, 110),
            },
            {
                'phone': '09126666666',
                'first_name': 'الهام',
                'last_name': 'نوروزی',
                'specialty_slug': 'cardiology',
                'code': '131209',
                'fee': 470000,
                'address': 'تهران، پاسداران، نبش بوستان نهم، ساختمان پزشکان پارسیان، طبقه ۲',
                'clinic_phone': '02122557788',
                'bio': 'متخصص قلب و عروق، تست ورزش، هولتر فشار خون و پیشگیری از بیماری‌های عروق کرونر.',
                'avatar_url': 'https://randomuser.me/api/portraits/women/65.jpg',
                'fallback_color': (29, 78, 216),
            },
        ]

        created_doctors = []
        for idx, doc in enumerate(doctors_data, start=1):
            user = User.objects.create_user(
                phone_number=doc['phone'],
                password='Password123!',
                first_name=doc['first_name'],
                last_name=doc['last_name'],
                role=User.Role.DOCTOR,
            )

            profile = DoctorProfile(
                user=user,
                specialty=specialties[doc['specialty_slug']],
                medical_council_code=doc['code'],
                bio=doc['bio'],
                consultation_fee=doc['fee'],
                clinic_address=doc['address'],
                clinic_phone=doc['clinic_phone'],
                is_verified=True,
            )

            img_bytes = self.fetch_avatar_bytes(doc['avatar_url'], doc['fallback_color'])
            profile.avatar.save(f'doctor_{idx}.jpg', ContentFile(img_bytes), save=False)
            profile.save()
            created_doctors.append(profile)

        patients_data = [
            ('09191111111', 'علی', 'محمدی'),
            ('09192222222', 'مریم', 'حسینی'),
            ('09193333333', 'رضا', 'کریمی'),
        ]
        created_patients = []
        for phone, fname, lname in patients_data:
            p = User.objects.create_user(
                phone_number=phone,
                password='Password123!',
                first_name=fname,
                last_name=lname,
                role=User.Role.PATIENT,
            )
            created_patients.append(p)

        today = timezone.localdate()
        slot_hours = [
            (time(9, 0), time(9, 30)),
            (time(9, 30), time(10, 0)),
            (time(10, 0), time(10, 30)),
            (time(10, 30), time(11, 0)),
            (time(16, 0), time(16, 30)),
            (time(16, 30), time(17, 0)),
            (time(17, 0), time(17, 30)),
        ]

        for doc_profile in created_doctors:
            for day_offset in range(1, 6):
                target_date = today + timedelta(days=day_offset)
                for s_time, e_time in slot_hours:
                    TimeSlot.objects.create(
                        doctor=doc_profile,
                        date=target_date,
                        start_time=s_time,
                        end_time=e_time,
                        is_booked=False,
                    )

        sample_reviews = [
            (5, 'بسیار خوش‌برخورد، باحوصله و دقیق بودند. تشخیص‌شان عالی بود و خیلی زود نتیجه گرفتم.'),
            (5, 'نظم مطب فوق‌العاده بود و بدون معطلی ویزیت شدم. کاملاً به سوالاتم پاسخ دادند.'),
            (4, 'پزشک بسیار حاذق و محترمی هستند، توضیحات کاملی درباره روند درمان ارائه دادند.'),
        ]

        for idx, doc_profile in enumerate(created_doctors):
            patient = created_patients[idx % len(created_patients)]
            past_slot = TimeSlot.objects.create(
                doctor=doc_profile,
                date=today - timedelta(days=2),
                start_time=time(11, 0),
                end_time=time(11, 30),
                is_booked=True,
            )
            completed_app = Appointment.objects.create(
                patient=patient,
                doctor=doc_profile,
                time_slot=past_slot,
                status=Appointment.Status.COMPLETED,
                patient_notes='چکاپ دوره‌ای',
            )
            Payment.objects.create(
                appointment=completed_app,
                user=patient,
                amount=doc_profile.consultation_fee,
                status=Payment.Status.SUCCESS,
                ref_id=f'9876543{idx}',
                paid_at=timezone.now() - timedelta(days=3),
            )

            rating_val, comment_text = sample_reviews[idx % len(sample_reviews)]
            DoctorReview.objects.create(
                doctor=doc_profile,
                patient=patient,
                appointment=completed_app,
                rating=rating_val,
                comment=comment_text,
                is_approved=True,
            )

        first_free_slot = TimeSlot.objects.filter(
            doctor=created_doctors[0], is_booked=False
        ).first()
        if first_free_slot:
            first_free_slot.is_booked = True
            first_free_slot.save()
            upcoming_app = Appointment.objects.create(
                patient=created_patients[0],
                doctor=created_doctors[0],
                time_slot=first_free_slot,
                status=Appointment.Status.CONFIRMED,
                patient_notes='بررسی نوار قلب و فشار خون',
            )
            Payment.objects.create(
                appointment=upcoming_app,
                user=created_patients[0],
                amount=created_doctors[0].consultation_fee,
                status=Payment.Status.SUCCESS,
                ref_id='11223344',
                paid_at=timezone.now(),
            )

        self.stdout.write(self.style.SUCCESS('--------------------------------------------------'))
        self.stdout.write(self.style.SUCCESS('داده‌های آزمایشی با موفقیت ایجاد شدند!'))
        self.stdout.write('حساب پزشک نمونه: 09121111111 | رمز عبور: Password123!')
        self.stdout.write('حساب بیمار نمونه: 09191111111 | رمز عبور: Password123!')
        self.stdout.write(self.style.SUCCESS('--------------------------------------------------'))