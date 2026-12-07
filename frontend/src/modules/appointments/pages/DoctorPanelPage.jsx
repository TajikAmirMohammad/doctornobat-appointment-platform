import { useState, useEffect, useRef } from 'react';
import {
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  Trash2,
  Phone,
  FileText,
  XCircle,
  AlertTriangle,
  Star,
  Stethoscope,
  Award,
  MessageSquare,
  Camera,
  Loader2,
  Edit3,
  MapPin,
  Banknote,
} from 'lucide-react';
import { appointmentsApi } from '../api/appointmentsApi';
import { doctorsApi } from '../../doctors/api/doctorsApi';
import { useAuth } from '../../accounts/context/AuthContext';
import BulkSlotForm from '../components/BulkSlotForm';
import {
  formatTime,
  formatJalaliDate,
  formatPrice,
  toPersianDigits,
} from '../../../shared/utils/formatters';

export default function DoctorPanelPage() {
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('appointments');
  const [appointments, setAppointments] = useState([]);
  const [slots, setSlots] = useState([]);
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Cancel confirmation modal state
  const [cancelModalAppointment, setCancelModalAppointment] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);

  // Edit clinic info modal state
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');
  const [editForm, setEditForm] = useState({
    consultation_fee: '',
    clinic_phone: '',
    clinic_address: '',
    bio: '',
  });

  const fetchDoctorData = async () => {
    setLoading(true);
    try {
      const [appRes, slotRes, profileRes] = await Promise.all([
        appointmentsApi.getDoctorAppointments(),
        appointmentsApi.getDoctorSlots(),
        doctorsApi.getMyDoctorProfile(),
      ]);

      setAppointments(appRes.data.results || appRes.data);
      setSlots(slotRes.data.results || slotRes.data);

      const profileData = profileRes.data;
      setDoctorProfile(profileData);

      if (profileData?.id) {
        const [detailRes, reviewsRes] = await Promise.all([
          doctorsApi.getDoctorDetail(profileData.id),
          doctorsApi.getDoctorReviews(profileData.id),
        ]);
        setDoctorProfile((prev) => ({
          ...prev,
          ...detailRes.data,
        }));
        setReviews(reviewsRes.data.results || reviewsRes.data);
      }
    } catch (err) {
      console.error('Error loading doctor panel data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorData();
  }, []);

  const openEditProfileModal = () => {
    setEditError('');
    setEditForm({
      consultation_fee: doctorProfile?.consultation_fee || '',
      clinic_phone: (doctorProfile?.clinic_phone || '').replace(/\D/g, '').slice(0, 11),
      clinic_address: doctorProfile?.clinic_address || '',
      bio: doctorProfile?.bio || '',
    });
    setIsEditProfileOpen(true);
  };

  const handleSaveProfileInfo = async (e) => {
    e.preventDefault();
    setEditError('');
    setFeedback({ type: '', text: '' });

    const cleanPhone = editForm.clinic_phone.trim();
    if (cleanPhone && !/^0\d{10}$/.test(cleanPhone)) {
      setEditError('شماره تماس مطب باید دقیقاً ۱۱ رقم و با ۰ شروع شود (مثلاً 02188776655).');
      return;
    }

    setEditSaving(true);
    try {
      const formData = new FormData();
      if (editForm.consultation_fee !== '') {
        formData.append('consultation_fee', Number(editForm.consultation_fee));
      }
      formData.append('clinic_phone', cleanPhone);
      formData.append('clinic_address', editForm.clinic_address.trim());
      formData.append('bio', editForm.bio.trim());

      const res = await doctorsApi.updateMyDoctorProfile(formData);
      setDoctorProfile((prev) => ({
        ...prev,
        ...res.data,
      }));
      setIsEditProfileOpen(false);
      setFeedback({ type: 'success', text: 'اطلاعات مطب و تعرفه ویزیت با موفقیت به‌روزرسانی شد.' });
    } catch (err) {
      setEditError(
        err.response?.data?.clinic_phone?.[0] ||
          err.response?.data?.consultation_fee?.[0] ||
          err.response?.data?.error ||
          'خطا در ذخیره تغییرات پروفایل.'
      );
    } finally {
      setEditSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', text: 'لطفاً یک فایل تصویری معتبر (JPG یا PNG) انتخاب کنید.' });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'حجم تصویر نباید بیشتر از ۲ مگابایت باشد.' });
      return;
    }

    const formData = new FormData();
    formData.append('avatar', file);

    setAvatarUploading(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await doctorsApi.updateMyDoctorProfile(formData);
      setDoctorProfile((prev) => ({
        ...prev,
        avatar: res.data.avatar,
      }));
      setFeedback({ type: 'success', text: 'تصویر پروفایل شما با موفقیت به‌روزرسانی شد.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.avatar?.[0] || err.response?.data?.error || 'خطا در آپلود تصویر پروفایل.',
      });
    } finally {
      setAvatarUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleCompleteAppointment = async (appointmentId) => {
    setFeedback({ type: '', text: '' });
    try {
      await appointmentsApi.completeAppointment(appointmentId);
      setFeedback({ type: 'success', text: 'وضعیت نوبت به «انجام شده» تغییر یافت.' });
      await fetchDoctorData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'خطا در تکمیل نوبت.',
      });
    }
  };

  const confirmCancelAppointment = async () => {
    if (!cancelModalAppointment) return;
    setCancelLoading(true);
    setFeedback({ type: '', text: '' });
    try {
      await appointmentsApi.cancelAppointment(cancelModalAppointment.id);
      setFeedback({ type: 'success', text: 'نوبت بیمار لغو شد و زمان مربوطه آزاد گردید.' });
      setCancelModalAppointment(null);
      await fetchDoctorData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'خطا در لغو نوبت.',
      });
      setCancelModalAppointment(null);
    } finally {
      setCancelLoading(false);
    }
  };

  const handleDeleteSlot = async (slotId) => {
    setFeedback({ type: '', text: '' });
    try {
      await appointmentsApi.deleteDoctorSlot(slotId);
      setFeedback({ type: 'success', text: 'بازه زمانی حذف شد.' });
      await fetchDoctorData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.error || 'امکان حذف این بازه زمانی وجود ندارد.',
      });
    }
  };

  const doctorDisplayName =
    doctorProfile?.full_name ||
    (user?.first_name ? `دکتر ${user.first_name} ${user.last_name}` : 'پزشک محترم');

  const averageRating =
    doctorProfile?.average_rating ??
    (reviews.length > 0
      ? reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length
      : 0);

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top Header & Navigation Tabs */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900">پنل مدیریت مطب پزشک</h1>
            <p className="text-sm text-slate-500 mt-1">
              خوش آمدید، {doctorDisplayName} — مدیریت نوبت‌ها، برنامه زمان‌بندی و دیدگاه بیماران
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100 rounded-2xl sm:rounded-full">
            <button
              type="button"
              onClick={() => setActiveTab('appointments')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'appointments' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              نوبت بیماران ({toPersianDigits(appointments.length)})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('slots')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'slots' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              مدیریت زمان‌بندی ({toPersianDigits(slots.length)})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'reviews' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600'
              }`}
            >
              دیدگاه بیماران ({toPersianDigits(reviews.length)})
            </button>
          </div>
        </div>

        {/* Main 2-Column Layout: Doctor Portrait Card (Right) + Workspace (Left) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Right Column: Large Doctor Profile & Rating Showcase Card */}
          <aside className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-5 lg:sticky lg:top-28">
            <div className="relative w-full aspect-[4/4.2] rounded-3xl bg-gradient-to-br from-blue-500 to-blue-700 p-4 overflow-hidden shadow-lg shadow-blue-600/20 group">
              <div className="w-full h-full rounded-2xl overflow-hidden bg-blue-400/20 flex items-center justify-center relative">
                {doctorProfile?.avatar ? (
                  <img
                    src={doctorProfile.avatar}
                    alt={doctorDisplayName}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <Stethoscope className="w-20 h-20 text-white/80" />
                )}

                {avatarUploading && (
                  <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs flex flex-col items-center justify-center text-white gap-2">
                    <Loader2 className="w-7 h-7 animate-spin" />
                    <span className="text-xs font-bold">در حال بارگذاری...</span>
                  </div>
                )}
              </div>

              {doctorProfile?.is_verified && (
                <span className="absolute top-6 right-6 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/95 text-emerald-700 text-[11px] font-bold shadow-sm">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  تاییدشده
                </span>
              )}

              {/* Change Avatar Button */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={avatarUploading}
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-6 left-6 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/95 hover:bg-white text-slate-800 text-xs font-bold shadow-md transition-all cursor-pointer"
              >
                <Camera className="w-4 h-4 text-blue-600" />
                <span>تغییر تصویر</span>
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-xl font-black text-slate-900">{doctorDisplayName}</h2>
                  <p className="text-xs font-bold text-blue-600 mt-1">
                    {doctorProfile?.specialty?.name || 'متخصص پزشکی'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openEditProfileModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-600 text-[11px] font-bold transition-colors shrink-0 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  ویرایش مطب
                </button>
              </div>

              {doctorProfile?.medical_council_code && (
                <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 px-3 py-1.5 rounded-xl">
                  <Award className="w-4 h-4 text-blue-600" />
                  <span>کد نظام پزشکی: {toPersianDigits(doctorProfile.medical_council_code)}</span>
                </div>
              )}

              {/* Consultation Fee & Clinic Info Summary */}
              <div className="space-y-2 text-xs text-slate-600 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-100">
                {doctorProfile?.consultation_fee && (
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <Banknote className="w-4 h-4 text-emerald-600" />
                      تعرفه ویزیت:
                    </span>
                    <span className="font-extrabold text-slate-900">
                      {formatPrice(doctorProfile.consultation_fee)}
                    </span>
                  </div>
                )}

                {doctorProfile?.clinic_phone && (
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <Phone className="w-3.5 h-3.5 text-blue-600" />
                      تلفن مطب:
                    </span>
                    <span dir="ltr" className="font-bold text-slate-800">
                      {toPersianDigits(doctorProfile.clinic_phone)}
                    </span>
                  </div>
                )}

                {doctorProfile?.clinic_address && (
                  <div className="flex items-start gap-1.5 pt-1 border-t border-slate-200/60">
                    <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span className="text-[11px] text-slate-600 leading-relaxed">
                      {doctorProfile.clinic_address}
                    </span>
                  </div>
                )}
              </div>

              {/* Rating Summary Box */}
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-100 flex items-center justify-between">
                <div>
                  <span className="block text-[11px] text-slate-500 font-medium">امتیاز رضایت بیماران</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="text-xl font-black text-slate-900">
                      {averageRating > 0 ? toPersianDigits(averageRating.toFixed(1)) : 'بدون امتیاز'}
                    </span>
                    <span className="text-xs text-slate-400">از ۵</span>
                  </div>
                </div>
                <div className="text-left">
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= Math.round(averageRating)
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('reviews')}
                    className="text-[11px] font-bold text-blue-600 hover:underline mt-1 cursor-pointer"
                  >
                    مشاهده {toPersianDigits(reviews.length)} دیدگاه
                  </button>
                </div>
              </div>

              {doctorProfile?.bio && (
                <p className="text-xs text-slate-500 leading-relaxed pt-1 border-t border-slate-100">
                  {doctorProfile.bio}
                </p>
              )}
            </div>
          </aside>

          {/* Left Column: Bulk Slot Creator + Active Tab Content */}
          <div className="lg:col-span-8 space-y-6">
            <BulkSlotForm onSlotsCreated={fetchDoctorData} />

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

            {/* Tab 1: Patient Appointments */}
            {activeTab === 'appointments' && (
              <div className="space-y-4">
                {loading ? (
                  <div className="h-40 bg-white rounded-3xl animate-pulse" />
                ) : appointments.length === 0 ? (
                  <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center">
                    <Users className="w-12 h-12 text-blue-600 mx-auto mb-3 opacity-80" />
                    <h3 className="text-base font-bold text-slate-900">هنوز نوبتی برای شما ثبت نشده است</h3>
                  </div>
                ) : (
                  appointments.map((app) => (
                    <div
                      key={app.id}
                      className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-base font-extrabold text-slate-900">
                            بیمار: {app.patient_name}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-semibold">
                            <Phone className="w-3.5 h-3.5 text-blue-600" />
                            {toPersianDigits(app.patient_phone)}
                          </span>
                          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                            {app.status_display}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1.5 font-bold">
                            <Calendar className="w-4 h-4 text-blue-600" />
                            {formatJalaliDate(app.date)}
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-bold">
                            <Clock className="w-4 h-4 text-blue-600" />
                            ساعت {formatTime(app.start_time)} تا {formatTime(app.end_time)}
                          </span>
                          <span>کد رهگیری: {app.tracking_code}</span>
                        </div>

                        {app.patient_notes && (
                          <div className="flex items-start gap-1.5 text-xs text-slate-500 bg-slate-50 p-3 rounded-2xl mt-2">
                            <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                            <span>توضیحات بیمار: {app.patient_notes}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        {app.status === 'CONFIRMED' && (
                          <button
                            type="button"
                            onClick={() => handleCompleteAppointment(app.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            ثبت انجام ویزیت
                          </button>
                        )}

                        {(app.status === 'PENDING' || app.status === 'CONFIRMED') && (
                          <button
                            type="button"
                            onClick={() => setCancelModalAppointment(app)}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-all cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                            لغو نوبت
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Tab 2: Time Slots */}
            {activeTab === 'slots' && (
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                <h2 className="text-base font-extrabold text-slate-900 mb-4">بازه‌های زمانی تعریف‌شده</h2>
                {slots.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-8">
                    هنوز بازه زمانی تعریف نکرده‌اید. از فرم بالا برای ایجاد گروهی نوبت استفاده کنید.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {slots.map((slot) => (
                      <div
                        key={slot.id}
                        className={`p-4 rounded-2xl border flex items-center justify-between ${
                          slot.is_booked
                            ? 'bg-blue-50/50 border-blue-100'
                            : 'bg-slate-50 border-slate-100'
                        }`}
                      >
                        <div>
                          <span className="block text-xs font-bold text-slate-800">
                            {formatJalaliDate(slot.date, false)}
                          </span>
                          <span className="text-xs text-slate-500 mt-0.5 block">
                            ساعت {formatTime(slot.start_time)} تا {formatTime(slot.end_time)}
                          </span>
                        </div>

                        {slot.is_booked ? (
                          <span className="px-2.5 py-1 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                            رزرو شده
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleDeleteSlot(slot.id)}
                            title="حذف بازه آزاد"
                            className="p-2 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Patient Reviews & Ratings */}
            {activeTab === 'reviews' && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <MessageSquare className="w-5 h-5 text-blue-600" />
                    <h2 className="text-base font-extrabold text-slate-900">
                      دیدگاه‌ها و امتیازات بیماران ({toPersianDigits(reviews.length)})
                    </h2>
                  </div>
                  {averageRating > 0 && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      میانگین: {toPersianDigits(averageRating.toFixed(1))} از ۵
                    </span>
                  )}
                </div>

                {reviews.length === 0 ? (
                  <div className="text-center py-10 space-y-2">
                    <Star className="w-10 h-10 text-slate-300 mx-auto" />
                    <p className="text-sm font-bold text-slate-700">هنوز دیدگاهی ثبت نشده است</p>
                    <p className="text-xs text-slate-400">
                      پس از اتمام ویزیت، بیماران می‌توانند امتیاز و نظر خود را برای شما ثبت کنند.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="p-5 rounded-2xl bg-slate-50/70 border border-slate-100 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-900">
                            {rev.patient_name || 'بیمار دکترنوبت'}
                          </span>
                          <div className="flex items-center gap-1 text-amber-400">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-3.5 h-3.5 ${
                                  star <= rev.rating
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-300'
                                }`}
                              />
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
            )}
          </div>
        </div>
      </div>

      {/* Centered Cancel Confirmation Modal */}
      {cancelModalAppointment && (
        <div
          onClick={() => !cancelLoading && setCancelModalAppointment(null)}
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
                آیا از لغو نوبت این بیمار اطمینان دارید؟
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                نوبت بیمار <strong className="text-slate-700">{cancelModalAppointment.patient_name}</strong> در تاریخ{' '}
                <strong className="text-slate-700">{formatJalaliDate(cancelModalAppointment.date)}</strong> ساعت{' '}
                <strong className="text-slate-700">{formatTime(cancelModalAppointment.start_time)}</strong> لغو خواهد شد و این بازه زمانی دوباره آزاد می‌شود.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={cancelLoading}
                onClick={confirmCancelAppointment}
                className="flex-1 py-3 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-600/20 transition-all disabled:opacity-50 cursor-pointer"
              >
                {cancelLoading ? 'در حال لغو...' : 'بله، لغو نوبت'}
              </button>
              <button
                type="button"
                disabled={cancelLoading}
                onClick={() => setCancelModalAppointment(null)}
                className="flex-1 py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Centered Edit Clinic Info Modal */}
      {isEditProfileOpen && (
        <div
          onClick={() => !editSaving && setIsEditProfileOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-3xl p-7 sm:p-8 shadow-2xl border border-slate-100 space-y-5"
          >
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">ویرایش اطلاعات مطب و تعرفه</h3>
              <p className="text-xs text-slate-500 mt-1">
                تغییرات بلافاصله در صفحه پروفایل عمومی شما برای بیماران نمایش داده می‌شود
              </p>
            </div>

            {editError && (
              <div className="p-3 rounded-2xl bg-red-50 border border-red-100 text-red-600 text-xs font-bold">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveProfileInfo} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    تعرفه ویزیت (تومان)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    required
                    value={editForm.consultation_fee}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, consultation_fee: e.target.value }))
                    }
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    تلفن تماس مطب (۱۱ رقم)
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={11}
                    placeholder="02188776655"
                    value={editForm.clinic_phone}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 11);
                      setEditForm((prev) => ({ ...prev, clinic_phone: digitsOnly }));
                    }}
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs text-slate-800 text-left font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">نشانی مطب</label>
                <input
                  type="text"
                  placeholder="تهران، خیابان ولیعصر، کوچه..."
                  value={editForm.clinic_address}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, clinic_address: e.target.value }))
                  }
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  درباره پزشک و سوابق تحصیلی
                </label>
                <textarea
                  rows={3}
                  placeholder="توضیحاتی درباره سوابق تخصصی و خدمات مطب..."
                  value={editForm.bio}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, bio: e.target.value }))}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs text-slate-800 resize-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={editSaving}
                  className="flex-1 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {editSaving ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                </button>
                <button
                  type="button"
                  disabled={editSaving}
                  onClick={() => setIsEditProfileOpen(false)}
                  className="px-6 py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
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