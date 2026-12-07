import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Stethoscope,
  BadgeCheck,
  Star,
  MapPin,
  Phone,
  FileText,
  ShieldCheck,
  MessageSquare,
  Info,
} from 'lucide-react';
import { doctorsApi } from '../api/doctorsApi';
import { appointmentsApi } from '../../appointments/api/appointmentsApi';
import { paymentsApi } from '../../payments/api/paymentsApi';
import { useAuth } from '../../accounts/context/AuthContext';
import SlotPicker from '../../appointments/components/SlotPicker';
import { formatPrice, formatTime, formatJalaliDate } from '../../../shared/utils/formatters';

export default function DoctorDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, setIsAuthModalOpen } = useAuth();

  const [doctor, setDoctor] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [patientNotes, setPatientNotes] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');

  const isDoctorAccount = user?.role === 'DOCTOR';

  useEffect(() => {
    const fetchDoctorData = async () => {
      setLoading(true);
      try {
        const [docRes, revRes] = await Promise.all([
          doctorsApi.getDoctorDetail(id),
          doctorsApi.getDoctorReviews(id),
        ]);
        setDoctor(docRes.data);
        setReviews(revRes.data.results || revRes.data);
      } catch (err) {
        console.error('Error loading doctor details:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDoctorData();
  }, [id]);

  const handleBookAndPay = async () => {
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }

    if (isDoctorAccount) {
      setBookingError('رزرو نوبت فقط برای حساب‌های کاربری بیمار امکان‌پذیر است.');
      return;
    }

    if (!selectedSlot) {
      setBookingError('لطفاً ابتدا یکی از بازه‌های زمانی را انتخاب کنید.');
      return;
    }

    setBookingError('');
    setBookingLoading(true);

    try {
      const bookRes = await appointmentsApi.bookAppointment(selectedSlot.id, patientNotes);
      const appointmentId = bookRes.data.appointment.id;

      const payRes = await paymentsApi.initiatePayment(appointmentId);
      const paymentInfo = payRes.data.payment;

      navigate(`/payment/gateway/${paymentInfo.authority}`, {
        state: {
          payment: paymentInfo,
          doctorName: doctor.full_name,
          slotDate: formatJalaliDate(selectedSlot.date),
          slotTime: `${formatTime(selectedSlot.start_time)} تا ${formatTime(selectedSlot.end_time)}`,
        },
      });
    } catch (err) {
      setBookingError(
        err.response?.data?.error ||
          err.response?.data?.detail ||
          'خطا در ثبت نوبت. ممکن است این زمان لحظاتی پیش رزرو شده باشد.'
      );
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 py-12 flex justify-center">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="min-h-screen bg-slate-50 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">پزشک مورد نظر یافت نشد.</h2>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                <div className="w-24 h-24 rounded-3xl bg-blue-50 text-blue-600 flex items-center justify-center overflow-hidden border-2 border-blue-100 shrink-0">
                  {doctor.avatar ? (
                    <img
                      src={doctor.avatar}
                      alt={doctor.full_name}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <Stethoscope className="w-12 h-12" />
                  )}
                </div>

                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-black text-slate-900">{doctor.full_name}</h1>
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
                      <BadgeCheck className="w-4 h-4" />
                      کد نظام پزشکی: {doctor.medical_council_code}
                    </span>
                  </div>

                  <p className="text-sm font-bold text-blue-600 mt-1.5">
                    تخصص {doctor.specialty?.name}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 mt-4">
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-100 text-amber-600 text-xs font-bold">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      <span>
                        {doctor.average_rating > 0 ? doctor.average_rating.toFixed(1) : 'بدون امتیاز'}
                      </span>
                      <span className="text-slate-400 font-normal">
                        ({doctor.reviews_count} نظر بیمار)
                      </span>
                    </div>

                    <div className="text-xs font-semibold text-slate-500">
                      تعرفه ویزیت:{' '}
                      <span className="text-slate-900 font-extrabold">
                        {formatPrice(doctor.consultation_fee)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-100">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900 mb-3">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>درباره پزشک و سوابق</span>
                </h2>
                <p className="text-sm text-slate-600 leading-7">
                  {doctor.bio ||
                    `دکتر ${doctor.full_name.replace('دکتر ', '')} از پزشکان تاییدشده در حوزه ${
                      doctor.specialty?.name
                    } می‌باشند که خدمات تشخیص و درمان را با بالاترین استانداردهای پزشکی ارائه می‌دهند.`}
                </p>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-xs font-bold text-slate-800">نشانی مطب</span>
                    <span className="text-xs text-slate-500 mt-1 block leading-relaxed">
                      {doctor.clinic_address || 'ثبت نشده است'}
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 flex items-start gap-3">
                  <Phone className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-xs font-bold text-slate-800">تلفن تماس مطب</span>
                    <span dir="ltr" className="text-xs text-slate-600 font-semibold mt-1 block text-right">
                      {doctor.clinic_phone || 'ثبت نشده است'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                  <MessageSquare className="w-5 h-5 text-blue-600" />
                  <span>نظرات بیماران مراجعه‌کننده ({reviews.length})</span>
                </h2>
              </div>

              {reviews.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-6">
                  هنوز دیدگاهی برای این پزشک ثبت نشده است.
                </p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">{rev.patient_name}</span>
                        <div className="flex items-center gap-1 text-amber-400">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} className="w-3.5 h-3.5 fill-amber-400" />
                          ))}
                        </div>
                      </div>
                      {rev.comment && (
                        <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-xl shadow-slate-200/50 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">رزرو آنلاین نوبت مطب</h2>
                  <p className="text-xs text-slate-500 mt-0.5">تایید آنی پس از پرداخت آنلاین</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                  نوبت‌دهی فعال
                </span>
              </div>

              <SlotPicker
                doctorId={doctor.id}
                selectedSlot={isDoctorAccount ? null : selectedSlot}
                onSelectSlot={(slot) => {
                  if (!isDoctorAccount) setSelectedSlot(slot);
                }}
              />

              {isDoctorAccount ? (
                <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-100 space-y-3">
                  <div className="flex items-start gap-2.5 text-blue-800">
                    <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <p className="text-xs leading-relaxed font-medium">
                      شما با <strong>حساب کاربری پزشک</strong> وارد شده‌اید. قابلیت رزرو نوبت فقط برای حساب‌های کاربری بیمار فعال است.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/doctor-panel')}
                    className="w-full py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                  >
                    بازگشت به پنل مدیریت مطب من
                  </button>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      توضیحات یا علت مراجعه (اختیاری)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="مثلاً: چکاپ دوره‌ای، تفسیر آزمایش..."
                      value={patientNotes}
                      onChange={(e) => setPatientNotes(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs text-slate-700 bg-slate-50/50 resize-none"
                    />
                  </div>

                  {bookingError && (
                    <div className="p-3 rounded-2xl bg-red-50 border border-red-100 text-red-600 text-xs font-medium">
                      {bookingError}
                    </div>
                  )}

                  <div className="pt-4 border-t border-slate-100 space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500 font-medium">مبلغ قابل پرداخت:</span>
                      <span className="text-base font-black text-blue-600">
                        {formatPrice(doctor.consultation_fee)}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={bookingLoading || !selectedSlot}
                      onClick={handleBookAndPay}
                      className="w-full py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-lg shadow-blue-600/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {bookingLoading
                        ? 'در حال انتقال به درگاه پرداخت...'
                        : user
                        ? 'ثبت نوبت و پرداخت آنلاین'
                        : 'ورود به حساب و رزرو نوبت'}
                    </button>

                    <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      <span>تضمین بازگشت وجه در صورت لغو نوبت طبق قوانین سامانه</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}