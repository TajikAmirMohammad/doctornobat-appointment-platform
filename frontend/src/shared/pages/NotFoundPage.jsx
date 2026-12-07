import { Link } from 'react-router-dom';
import { SearchX, Home, Stethoscope } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 sm:p-10 border border-slate-100 shadow-xl shadow-slate-200/50 text-center space-y-6">
        <div className="w-20 h-20 rounded-3xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <SearchX className="w-10 h-10" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3.5 py-1 rounded-full bg-red-50 text-red-600 text-xs font-extrabold">
            خطای ۴۰۴
          </span>
          <h1 className="text-2xl font-black text-slate-900">صفحه مورد نظر یافت نشد!</h1>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            نشانی اینترنتی که وارد کرده‌اید وجود ندارد، حذف شده یا به آدرس دیگری منتقل شده است.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/25 transition-all"
          >
            <Home className="w-4 h-4" />
            <span>بازگشت به صفحه اصلی</span>
          </Link>

          <Link
            to="/doctors"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
          >
            <Stethoscope className="w-4 h-4" />
            <span>جستجوی پزشکان</span>
          </Link>
        </div>
      </div>
    </div>
  );
}