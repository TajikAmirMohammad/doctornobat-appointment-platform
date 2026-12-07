import { useState, useEffect, useMemo } from 'react';
import { Calendar, Clock, AlertCircle } from 'lucide-react';
import { appointmentsApi } from '../api/appointmentsApi';
import { formatTime, formatJalaliDate } from '../../../shared/utils/formatters';

export default function SlotPicker({ doctorId, selectedSlot, onSelectSlot }) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState('');

  useEffect(() => {
    const fetchSlots = async () => {
      setLoading(true);
      try {
        const res = await appointmentsApi.getAvailableSlots(doctorId);
        const data = res.data.results || res.data;
        setSlots(data);
        if (data.length > 0) {
          setSelectedDate(data[0].date);
        }
      } catch (err) {
        console.error('Error fetching available slots:', err);
      } finally {
        setLoading(false);
      }
    };
    if (doctorId) fetchSlots();
  }, [doctorId]);

  const availableDates = useMemo(() => {
    const unique = [...new Set(slots.map((s) => s.date))];
    return unique.sort();
  }, [slots]);

  const filteredSlots = useMemo(() => {
    return slots.filter((s) => s.date === selectedDate);
  }, [slots, selectedDate]);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-12 bg-slate-100 rounded-2xl w-full" />
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-11 bg-slate-100 rounded-full" />
          ))}
        </div>
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 text-center">
        <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
        <p className="text-sm font-bold text-slate-700">در حال حاضر نوبت آزادی ثبت نشده است</p>
        <p className="text-xs text-slate-500 mt-1">
          لطفاً ساعاتی دیگر مجدداً بررسی کنید.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Step 1: Jalali Date Selector Pills */}
      <div>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 mb-3">
          <Calendar className="w-4 h-4 text-blue-600" />
          <span>۱. انتخاب تاریخ مراجعه:</span>
        </label>
        <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
          {availableDates.map((dateStr) => {
            const isSelected = dateStr === selectedDate;
            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => {
                  setSelectedDate(dateStr);
                  onSelectSlot(null);
                }}
                className={`px-4 py-2.5 rounded-2xl text-xs font-bold border transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/20'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-400'
                }`}
              >
                {formatJalaliDate(dateStr)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Persian Time Slot Pills */}
      <div>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 mb-3">
          <Clock className="w-4 h-4 text-blue-600" />
          <span>۲. انتخاب ساعت دقیق ویزیت:</span>
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {filteredSlots.map((slot) => {
            const isSelected = selectedSlot?.id === slot.id;
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => onSelectSlot(slot)}
                className={`py-2.5 px-3 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/25 scale-[1.02]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-500 hover:text-blue-600'
                }`}
              >
                {formatTime(slot.start_time)} تا {formatTime(slot.end_time)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}