import { Link } from 'react-router-dom';
import { Star, MapPin, Stethoscope, BadgeCheck, ArrowLeft } from 'lucide-react';
import { formatPrice } from '../../../shared/utils/formatters';

export default function DoctorCard({ doctor }) {
  return (
    <div className="group bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-xl hover:shadow-blue-600/10 transition-all flex flex-col justify-between">
      <div>
        {/* Top Row: Avatar & Rating Badge */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center overflow-hidden border border-blue-100 shrink-0">
              {doctor.avatar ? (
                <img
                  src={doctor.avatar}
                  alt={doctor.full_name}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <Stethoscope className="w-8 h-8" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors">
                  {doctor.full_name}
                </h3>
                <BadgeCheck className="w-4 h-4 text-blue-600 shrink-0" title="تاییدشده نظام پزشکی" />
              </div>
              <p className="text-xs font-semibold text-blue-600 mt-1">
                {doctor.specialty?.name}
              </p>
              <span className="inline-block text-[11px] text-slate-400 mt-1">
                کد نظام پزشکی: {doctor.medical_council_code}
              </span>
            </div>
          </div>

          {/* Rating Pill */}
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-100 text-amber-600 text-xs font-bold shrink-0">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>{doctor.average_rating > 0 ? doctor.average_rating.toFixed(1) : 'جدید'}</span>
            {doctor.reviews_count > 0 && (
              <span className="text-[10px] text-slate-400 font-normal">
                ({doctor.reviews_count})
              </span>
            )}
          </div>
        </div>

        {/* Clinic Address */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-500">
          <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <span className="line-clamp-2 leading-relaxed">
            {doctor.clinic_address || 'مطب حضوری — آدرس ثبت نشده است'}
          </span>
        </div>
      </div>

      {/* Bottom Row: Consultation Fee & Book CTA */}
      <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          <span className="block text-[11px] text-slate-400">تعرفه ویزیت</span>
          <span className="text-sm font-extrabold text-slate-900">
            {formatPrice(doctor.consultation_fee)}
          </span>
        </div>

        <Link
          to={`/doctors/${doctor.id}`}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition-all"
        >
          <span>دریافت نوبت</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}