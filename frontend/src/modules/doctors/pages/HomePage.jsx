import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Search,
  Stethoscope,
  MapPin,
  Calendar,
  Star,
  ArrowLeft,
  HeartPulse,
  Brain,
  Baby,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  Zap,
  RefreshCw,
} from 'lucide-react';
import { doctorsApi } from '../api/doctorsApi';
import { toPersianDigits } from '../../../shared/utils/formatters';

export default function HomePage() {
  const navigate = useNavigate();
  const [specialties, setSpecialties] = useState([]);
  const [topDoctors, setTopDoctors] = useState([]);
  const [activeDocIndex, setActiveDocIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [specRes, docRes] = await Promise.all([
          doctorsApi.getSpecialties(),
          doctorsApi.getDoctors(),
        ]);
        setSpecialties(specRes.data.results || specRes.data);
        const doctors = docRes.data.results || docRes.data;
        if (doctors.length > 0) {
          setTopDoctors(doctors.slice(0, 6));
        }
      } catch (err) {
        console.error('Error loading homepage data:', err);
      }
    };
    fetchInitialData();
  }, []);

  // Auto-advance carousel every 4 seconds unless hovered
  useEffect(() => {
    if (topDoctors.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveDocIndex((prev) => (prev + 1) % topDoctors.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [topDoctors.length, isPaused]);

  const handleNextDoctor = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (topDoctors.length === 0) return;
    setActiveDocIndex((prev) => (prev + 1) % topDoctors.length);
  };

  const handlePrevDoctor = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (topDoctors.length === 0) return;
    setActiveDocIndex((prev) => (prev - 1 + topDoctors.length) % topDoctors.length);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedSpecialty) params.append('specialty_slug', selectedSpecialty);
    if (searchQuery.trim()) params.append('search', searchQuery.trim());
    navigate(`/doctors?${params.toString()}`);
  };

  const getSpecialtyIcon = (spec) => {
    const text = `${spec.slug || ''} ${spec.name || ''}`.toLowerCase();
    if (text.includes('heart') || text.includes('cardio') || text.includes('قلب')) return HeartPulse;
    if (text.includes('neuro') || text.includes('brain') || text.includes('مغز') || text.includes('اعصاب')) return Brain;
    if (text.includes('pediatr') || text.includes('child') || text.includes('اطفال') || text.includes('کودک')) return Baby;
    if (text.includes('derma') || text.includes('skin') || text.includes('پوست') || text.includes('زیبایی')) return Sparkles;
    return Stethoscope;
  };

  const featuredDoctor = topDoctors[activeDocIndex] || null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Right Column: Headline, Floating Search Pill & Value Propositions */}
          <div className="lg:col-span-7 space-y-8">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              پزشکان آماده ویزیت امروز
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-black text-slate-900 leading-[1.2] tracking-tight">
              متخصص خود را پیدا کنید و{' '}
              <span className="text-blue-600">در چند دقیقه</span> نوبت بگیرید
            </h1>

            <p className="text-slate-500 text-base sm:text-lg max-w-xl leading-relaxed">
              جستجوی پزشکان بر اساس تخصص، مشاهده زمان‌های آزاد به‌صورت لحظه‌ای و رزرو آنلاین نوبت مطب با تایید آنی.
            </p>

            {/* Floating Capsule Search Bar */}
            <form
              onSubmit={handleSearch}
              className="bg-white p-2.5 rounded-3xl sm:rounded-full shadow-xl shadow-slate-200/70 border border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-2xl"
            >
              <div className="flex items-center gap-3 px-4 py-2.5 flex-1 border-b sm:border-b-0 sm:border-l border-slate-100">
                <Stethoscope className="w-5 h-5 text-blue-600 shrink-0" />
                <div className="w-full">
                  <span className="block text-[11px] text-slate-400 font-medium">تخصص پزشکی</span>
                  <select
                    value={selectedSpecialty}
                    onChange={(e) => setSelectedSpecialty(e.target.value)}
                    className="w-full text-sm font-semibold text-slate-800 bg-transparent outline-none cursor-pointer"
                  >
                    <option value="">همه تخصص‌ها</option>
                    {specialties.map((spec) => (
                      <option key={spec.id} value={spec.slug}>
                        {spec.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 px-4 py-2.5 flex-1">
                <MapPin className="w-5 h-5 text-blue-600 shrink-0" />
                <div className="w-full">
                  <span className="block text-[11px] text-slate-400 font-medium">نام پزشک یا محله</span>
                  <input
                    type="text"
                    placeholder="مثلاً: رضایی، ولیعصر..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full text-sm font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-normal bg-transparent outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="h-13 px-6 sm:w-13 sm:px-0 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 transition-all shrink-0 cursor-pointer"
              >
                <Search className="w-5 h-5" />
                <span className="sm:hidden text-sm font-semibold">جستجو</span>
              </button>
            </form>

            {/* Platform Value Propositions Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 max-w-2xl">
              <div className="flex items-center gap-3 bg-white/80 border border-slate-100 rounded-2xl p-3.5 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-slate-900">تایید آنی نوبت</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">بدون نیاز به تماس تلفنی</div>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-white/80 border border-slate-100 rounded-2xl p-3.5 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-slate-900">پزشکان تاییدشده</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">دارای کد نظام پزشکی</div>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-white/80 border border-slate-100 rounded-2xl p-3.5 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-slate-900">مدیریت و لغو آسان</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">کنترل کامل نوبت‌ها در پنل</div>
                </div>
              </div>
            </div>
          </div>

          {/* Left Column: Interactive Top Doctors Mini-Carousel */}
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="lg:col-span-5 relative flex flex-col items-center"
          >
            <div className="relative w-full max-w-md aspect-[4/4.3] rounded-[36px] bg-gradient-to-br from-blue-500 to-blue-700 p-6 flex flex-col justify-end overflow-visible shadow-2xl shadow-blue-600/25">
              {/* Clickable Portrait Frame */}
              <Link
                to={featuredDoctor ? `/doctors/${featuredDoctor.id}` : '/doctors'}
                className="group absolute inset-x-6 top-6 bottom-16 rounded-3xl overflow-hidden flex items-end justify-center bg-blue-400/20"
              >
                {featuredDoctor?.avatar ? (
                  <img
                    key={featuredDoctor.id}
                    src={featuredDoctor.avatar}
                    alt={featuredDoctor.full_name}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-white/90">
                    <Stethoscope className="w-24 h-24 stroke-[1.5] mb-3" />
                    <span className="text-sm font-medium bg-white/15 px-4 py-1.5 rounded-full">
                      پزشکان تاییدشده نظام پزشکی
                    </span>
                  </div>
                )}

                {/* Carousel Prev/Next Controls */}
                {topDoctors.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevDoctor}
                      title="پزشک قبلی"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-slate-800 flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextDoctor}
                      title="پزشک بعدی"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-slate-800 flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                  </>
                )}
              </Link>

              {/* Top-Left Floating Badge */}
              <div className="absolute -top-4 -left-3 sm:-left-6 bg-white rounded-2xl px-4 py-3 shadow-xl border border-slate-100 flex items-center gap-3 z-10">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-[11px] text-slate-400 font-medium">پزشکان برگزیده</span>
                  <span className="text-xs font-bold text-slate-900">رزرو آنلاین نوبت</span>
                </div>
              </div>

              {/* Bottom Floating Doctor Card */}
              <Link
                to={featuredDoctor ? `/doctors/${featuredDoctor.id}` : '/doctors'}
                className="relative z-10 -mb-10 bg-white rounded-2xl p-4 shadow-xl border border-slate-100 flex items-center justify-between gap-4 hover:scale-[1.02] transition-transform"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 font-bold flex items-center justify-center shrink-0">
                    <Stethoscope className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {featuredDoctor ? featuredDoctor.full_name : 'دکتر سارا احمدی'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {featuredDoctor?.specialty?.name || 'متخصص قلب و عروق'}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1 text-amber-400">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      <span className="text-xs font-bold text-slate-700">
                        {featuredDoctor?.average_rating
                          ? toPersianDigits(featuredDoctor.average_rating.toFixed(1))
                          : '۵.۰'}
                      </span>
                      {featuredDoctor?.reviews_count > 0 && (
                        <span className="text-[11px] text-slate-400">
                          ({toPersianDigits(featuredDoctor.reviews_count)} نظر)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold shrink-0 transition-colors">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  رزرو نوبت
                </span>
              </Link>
            </div>

            {/* Carousel Pagination Dots */}
            {topDoctors.length > 1 && (
              <div className="flex items-center gap-1.5 mt-14">
                {topDoctors.map((doc, idx) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setActiveDocIndex(idx)}
                    aria-label={doc.full_name}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === activeDocIndex ? 'w-6 bg-blue-600' : 'w-2 bg-slate-300 hover:bg-slate-400'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Popular Specialities Section */}
      <section id="specialties" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">تخصص‌های پرمراجعه</h2>
            <p className="text-sm text-slate-500 mt-1">انتخاب سریع پزشک بر اساس حوزه تخصصی</p>
          </div>
          <Link
            to="/doctors"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            مشاهده همه پزشکان
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {specialties.map((spec) => {
            const IconComponent = getSpecialtyIcon(spec);
            return (
              <Link
                key={spec.id}
                to={`/doctors?specialty_slug=${spec.slug}`}
                className="group bg-white hover:bg-blue-600 rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-xl hover:shadow-blue-600/20 transition-all flex flex-col justify-between min-h-[155px]"
              >
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 group-hover:bg-white/15 text-blue-600 group-hover:text-white flex items-center justify-center transition-colors">
                    <IconComponent className="w-6 h-6" />
                  </div>
                  <ArrowLeft className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:-translate-x-1 transition-all" />
                </div>

                <div className="mt-6">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-white transition-colors">
                    {spec.name}
                  </h3>
                  <p className="text-xs text-slate-400 group-hover:text-blue-100 mt-1 line-clamp-1">
                    {spec.description || 'مشاهده پزشکان متخصص'}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}