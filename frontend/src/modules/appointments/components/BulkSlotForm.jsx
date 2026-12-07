import { useState, useMemo } from 'react';
import { CalendarPlus } from 'lucide-react';
import { appointmentsApi } from '../api/appointmentsApi';
import { formatJalaliDate } from '../../../shared/utils/formatters';

export default function BulkSlotForm({ onSlotsCreated }) {
  // Generate next 30 days in ISO format with Jalali labels (100% native & crash-free)
  const upcomingDays = useMemo(() => {
    const days = [];
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const iso = `${year}-${month}-${day}`;
      days.push({
        iso,
        label: i === 0 ? `امروز (${formatJalaliDate(iso, false)})` : formatJalaliDate(iso),
      });
    }
    return days;
  }, []);

  const [date, setDate] = useState(upcomingDays[1]?.iso || upcomingDays[0]?.iso || '');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('12:00');
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const res = await appointmentsApi.createBulkSlots({
        date,
        start_time: startTime,
        end_time: endTime,
        duration_minutes: Number(durationMinutes),
      });
      setSuccessMsg(res.data.message);
      if (onSlotsCreated) onSlotsCreated();
    } catch (err) {
      const errData = err.response?.data;
      setError(
        errData?.error ||
          errData?.date?.[0] ||
          errData?.end_time?.[0] ||
          'خطا در ایجاد بازه‌های زمانی. از عدم هم‌پوشانی با شیفت‌های قبلی مطمئن شوید.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
      <div className="flex items-center gap-2.5 mb-5">
        <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <CalendarPlus className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-extrabold text-slate-900">تولید گروهی نوبت‌های مطب</h2>
          <p className="text-xs text-slate-500">انتخاب تاریخ شمسی و ایجاد خودکار بازه‌های زمانی بدون تداخل</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-2xl bg-red-50 border border-red-100 text-red-600 text-xs font-medium">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="mb-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-bold">
          {successMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">تاریخ شیفت (شمسی)</label>
          <select
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs font-semibold text-slate-800 bg-white cursor-pointer"
          >
            {upcomingDays.map((d) => (
              <option key={d.iso} value={d.iso}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">ساعت شروع</label>
          <input
            type="time"
            dir="ltr"
            required
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs font-semibold"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">ساعت پایان</label>
          <input
            type="time"
            dir="ltr"
            required
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs font-semibold"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-2">مدت هر ویزیت (دقیقه)</label>
          <select
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs font-semibold bg-white cursor-pointer"
          >
            <option value={15}>۱۵ دقیقه</option>
            <option value={20}>۲۰ دقیقه</option>
            <option value={30}>۳۰ دقیقه</option>
            <option value={45}>۴۵ دقیقه</option>
            <option value={60}>۶۰ دقیقه</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'در حال ایجاد...' : 'ایجاد نوبت‌ها'}
        </button>
      </form>
    </div>
  );
}