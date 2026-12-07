import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Stethoscope,
  CreditCard,
  XCircle,
  Star,
  CheckCircle2,
  AlertCircle,
  Hash,
  AlertTriangle,
  MessageSquare,
} from 'lucide-react';
import { appointmentsApi } from '../api/appointmentsApi';
import { paymentsApi } from '../../payments/api/paymentsApi';
import { doctorsApi } from '../../doctors/api/doctorsApi';
import { useAuth } from '../../accounts/context/AuthContext';
import { formatTime, formatJalaliDate, toPersianDigits } from '../../../shared/utils/formatters';

export default function PatientDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Cancel confirmation modal state
  const [cancelModalAppointment, setCancelModalAppointment] = useState(null);

  // Review modal state
  const [reviewModalAppointment, setReviewModalAppointment] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const res = await appointmentsApi.getMyAppointments();
      setAppointments(res.data.results || res.data);
    } catch (err) {
      console.error('Error fetching patient appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handlePayPending = async (appointment) => {
    setActionLoadingId(appointment.id);
    setFeedback({ type: '', text: '' });
    try {
      const payRes = await paymentsApi.initiatePayment(appointment.id);
      const paymentInfo = payRes.data.payment;
      navigate(`/payment/gateway/${paymentInfo.authority}`, {
        state: {
          payment: paymentInfo,
          doctorName: appointment.doctor_name,
          slotDate: formatJalaliDate(appointment.date),
          slotTime: `${formatTime(appointment.start_time)} تا ${formatTime(appointment.end_time)}`,
        },
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'خطا در ایجاد درخواست پرداخت.',
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const confirmCancelAppointment = async () => {
    if (!cancelModalAppointment) return;
    const appointmentId = cancelModalAppointment.id;

    setActionLoadingId(appointmentId);
    setFeedback({ type: '', text: '' });
    try {
      await appointmentsApi.cancelAppointment(appointmentId);
      setFeedback({ type: 'success', text: 'نوبت با موفقیت لغو شد.' });
      setCancelModalAppointment(null);
      await fetchAppointments();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'خطا در لغو نوبت.',
      });
      setCancelModalAppointment(null);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewModalAppointment) return;
    setReviewSubmitting(true);
    setFeedback({ type: '', text: '' });
    try {
      await doctorsApi.submitReview({
        appointment_id: reviewModalAppointment.id,
        rating,
        comment,
      });
      setFeedback({ type: 'success', text: 'دیدگاه و امتیاز شما با موفقیت ثبت شد.' });
      setReviewModalAppointment(null);
      setComment('');
      setRating(5);
      await fetchAppointments();
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err.response?.data?.appointment_id?.[0] ||
          err.response?.data?.error ||
          'امکان ثبت نظر برای این نوبت وجود ندارد (ممکن است قبلاً نظر ثبت کرده باشید).',
      });
      setReviewModalAppointment(null);
    } finally {
      setReviewSubmitting(false);
    }
  };

  const getStatusBadge = (status, statusDisplay) => {
    switch (status) {
      case 'CONFIRMED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {statusDisplay}
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold">
            <AlertCircle className="w-3.5 h-3.5" />
            {statusDisplay}
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {statusDisplay}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">
            <XCircle className="w-3.5 h-3.5" />
            {statusDisplay}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900">داشبورد نوبت‌های من</h1>
            <p className="text-sm text-slate-500 mt-1">
              خوش آمدید، {user?.first_name ? `${user.first_name} ${user.last_name}` : user?.phone_number}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/doctors')}
            className="px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md shadow-blue-600/20 transition-all cursor-pointer"
          >
            رزرو نوبت جدید
          </button>
        </div>

        {feedback.text && (
          <div
            className={`p-4 rounded-2xl text-xs font-bold border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-red-50 border-red-200 text-red-600'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-32 bg-white rounded-3xl border border-slate-100 animate-pulse" />
            ))}
          </div>
        ) : appointments.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center">
            <Calendar className="w-12 h-12 text-blue-600 mx-auto mb-3 opacity-80" />
            <h3 className="text-lg font-bold text-slate-900">هنوز نوبتی ثبت نکرده‌اید</h3>
            <p className="text-sm text-slate-500 mt-1">
              از بخش جستجوی پزشکان، متخصص مورد نظر خود را انتخاب و نوبت رزرو کنید.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {appointments.map((app) => (
              <div
                key={app.id}
                className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                        <Stethoscope className="w-5 h-5 text-blue-600" />
                        <span>{app.doctor_name}</span>
                      </div>
                      <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                        {app.specialty_name}
                      </span>
                      {getStatusBadge(app.status, app.status_display)}
                    </div>

                    <div className="flex flex-wrap items-center gap-5 text-xs text-slate-500 pt-1">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        {formatJalaliDate(app.date)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                        <Clock className="w-4 h-4 text-slate-400" />
                        ساعت {formatTime(app.start_time)} تا {formatTime(app.end_time)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-slate-600">
                        <Hash className="w-3.5 h-3.5 text-slate-400" />
                        کد رهگیری: <strong>{app.tracking_code}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {app.status === 'PENDING' && (
                      <button
                        type="button"
                        disabled={actionLoadingId === app.id}
                        onClick={() => handlePayPending(app)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                      >
                        <CreditCard className="w-4 h-4" />
                        پرداخت آنلاین
                      </button>
                    )}

                    {(app.status === 'PENDING' || app.status === 'CONFIRMED') && (
                      <button
                        type="button"
                        disabled={actionLoadingId === app.id}
                        onClick={() => setCancelModalAppointment(app)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-all cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        لغو نوبت
                      </button>
                    )}

                    {app.status === 'COMPLETED' && !app.review && (
                      <button
                        type="button"
                        onClick={() => setReviewModalAppointment(app)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-bold transition-all cursor-pointer"
                      >
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                        ثبت امتیاز و نظر
                      </button>
                    )}

                    {app.status === 'COMPLETED' && app.review && (
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-amber-50/70 border border-amber-200/70 text-amber-800 text-xs font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        امتیاز شما: {toPersianDigits(app.review.rating)} از ۵
                      </span>
                    )}
                  </div>
                </div>

                {/* Patient's Submitted Review Box */}
                {app.review && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <MessageSquare className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <span className="block text-[11px] font-bold text-slate-500">
                          دیدگاه ثبت‌شده شما برای این ویزیت:
                        </span>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {app.review.comment || 'بدون متن توضیحی (فقط ثبت امتیاز ستاره‌ای)'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0 self-end sm:self-center">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3.5 h-3.5 ${
                            star <= app.review.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Centered Cancel Confirmation Modal */}
      {cancelModalAppointment && (
        <div
          onClick={() => !actionLoadingId && setCancelModalAppointment(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-3xl p-7 shadow-2xl border border-slate-100 text-center space-y-5"
          >
            <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-slate-900">
                آیا از لغو این نوبت اطمینان دارید؟
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                نوبت ویزیت با <strong className="text-slate-700">{cancelModalAppointment.doctor_name}</strong> در تاریخ{' '}
                <strong className="text-slate-700">{formatJalaliDate(cancelModalAppointment.date)}</strong> ساعت{' '}
                <strong className="text-slate-700">{formatTime(cancelModalAppointment.start_time)}</strong> لغو خواهد شد و این عملیات قابل بازگشت نیست.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={actionLoadingId === cancelModalAppointment.id}
                onClick={confirmCancelAppointment}
                className="flex-1 py-3 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-600/20 transition-all disabled:opacity-50 cursor-pointer"
              >
                {actionLoadingId === cancelModalAppointment.id ? 'در حال لغو...' : 'بله، لغو نوبت'}
              </button>
              <button
                type="button"
                disabled={actionLoadingId === cancelModalAppointment.id}
                onClick={() => setCancelModalAppointment(null)}
                className="flex-1 py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Centered Review Modal */}
      {reviewModalAppointment && (
        <div
          onClick={() => !reviewSubmitting && setReviewModalAppointment(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl border border-slate-100 space-y-6"
          >
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                ثبت دیدگاه برای {reviewModalAppointment.doctor_name}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                تجربه ویزیت خود را با سایر بیماران به اشتراک بگذارید
              </p>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">امتیاز شما (۱ تا ۵):</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setRating(starVal)}
                      className="p-1.5 rounded-xl hover:bg-amber-50 transition-colors cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          starVal <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">متن دیدگاه:</label>
                <textarea
                  rows={3}
                  placeholder="برخورد پزشک، دقت تشخیص و زمان انتظار..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs resize-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="flex-1 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md transition-all cursor-pointer"
                >
                  {reviewSubmitting ? 'در حال ثبت...' : 'ثبت دیدگاه'}
                </button>
                <button
                  type="button"
                  onClick={() => setReviewModalAppointment(null)}
                  className="px-5 py-3 rounded-full bg-slate-100 text-slate-600 text-xs font-bold hover:bg-slate-200 transition-all cursor-pointer"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}