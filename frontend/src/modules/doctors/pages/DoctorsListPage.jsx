import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw, Stethoscope } from 'lucide-react';
import { doctorsApi } from '../api/doctorsApi';
import DoctorCard from '../components/DoctorCard';

export default function DoctorsListPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [doctors, setDoctors] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [specialty, setSpecialty] = useState(searchParams.get('specialty_slug') || '');
  const [maxFee, setMaxFee] = useState(searchParams.get('max_fee') || '');
  const [ordering, setOrdering] = useState(searchParams.get('ordering') || '-average_rating');

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
    setSpecialty(searchParams.get('specialty_slug') || '');
  }, [searchParams]);

  useEffect(() => {
    const fetchSpecialties = async () => {
      try {
        const res = await doctorsApi.getSpecialties();
        setSpecialties(res.data.results || res.data);
      } catch (err) {
        console.error('Error fetching specialties:', err);
      }
    };
    fetchSpecialties();
  }, []);

  useEffect(() => {
    const fetchDoctors = async () => {
      setLoading(true);
      try {
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (specialty) params.specialty_slug = specialty;
        if (maxFee) params.max_fee = maxFee;
        if (ordering) params.ordering = ordering;

        const res = await doctorsApi.getDoctors(params);
        setDoctors(res.data.results || res.data);
      } catch (err) {
        console.error('Error fetching doctors:', err);
      } finally {
        setLoading(false);
      }
    };

    const debounceTimer = setTimeout(fetchDoctors, 300);
    return () => clearTimeout(debounceTimer);
  }, [search, specialty, maxFee, ordering]);

  const handleResetFilters = () => {
    setSearch('');
    setSpecialty('');
    setMaxFee('');
    setOrdering('-average_rating');
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header & Capsule Search Bar */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                لیست پزشکان و متخصصین
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                پزشک مورد نظر خود را بر اساس تخصص، تعرفه ویزیت و امتیاز بیماران انتخاب کنید
              </p>
            </div>

            {/* Capsule Search Input */}
            <div className="relative w-full md:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute right-4 top-3.5" />
              <input
                type="text"
                placeholder="جستجوی نام پزشک، تخصص یا آدرس..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pr-11 pl-4 py-3 rounded-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none text-sm transition-all"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar Filters (Right Column in RTL) */}
          <aside className="lg:col-span-3 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                <span>فیلترهای جستجو</span>
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-blue-600 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                حذف فیلترها
              </button>
            </div>

            {/* Specialty Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2.5">تخصص پزشکی</label>
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-sm text-slate-700 bg-slate-50/50 cursor-pointer"
              >
                <option value="">همه تخصص‌ها</option>
                {specialties.map((spec) => (
                  <option key={spec.id} value={spec.slug}>
                    {spec.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Max Fee Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2.5">
                حداکثر تعرفه ویزیت (تومان)
              </label>
              <input
                type="number"
                dir="ltr"
                placeholder="مثلاً: 500000"
                value={maxFee}
                onChange={(e) => setMaxFee(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-sm text-left bg-slate-50/50"
              />
            </div>

            {/* Ordering Filter */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2.5">مرتب‌سازی بر اساس</label>
              <select
                value={ordering}
                onChange={(e) => setOrdering(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-sm text-slate-700 bg-slate-50/50 cursor-pointer"
              >
                <option value="-average_rating">بالاترین امتیاز بیماران</option>
                <option value="consultation_fee">کمترین تعرفه ویزیت</option>
                <option value="-consultation_fee">بیشترین تعرفه ویزیت</option>
                <option value="-created_at">جدیدترین پزشکان</option>
              </select>
            </div>
          </aside>

          {/* Main Doctors Grid (Left Column in RTL) */}
          <div className="lg:col-span-9">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-64 bg-white rounded-3xl border border-slate-100 p-6 animate-pulse"
                  />
                ))}
              </div>
            ) : doctors.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center">
                <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
                  <Stethoscope className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">پزشکی با این مشخصات یافت نشد</h3>
                <p className="text-sm text-slate-500 mt-2">
                  فیلترهای جستجو را تغییر دهید یا تمام پزشکان را مشاهده کنید.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-6 px-6 py-2.5 rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors cursor-pointer"
                >
                  نمایش همه پزشکان
                </button>
              </div>
            ) : (
              <>
                <div className="mb-4 text-xs font-semibold text-slate-500">
                  {doctors.length} پزشک تاییدشده یافت شد
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {doctors.map((doctor) => (
                    <DoctorCard key={doctor.id} doctor={doctor} />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}