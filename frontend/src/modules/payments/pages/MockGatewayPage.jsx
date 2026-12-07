import { useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, CreditCard, CheckCircle2, XCircle, ArrowLeft } from 'lucide-react';
import { paymentsApi } from '../api/paymentsApi';
import { formatPrice } from '../../../shared/utils/formatters';

export default function MockGatewayPage() {
  const { authority } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const paymentData = location.state?.payment;
  const doctorName = location.state?.doctorName || 'پزشک متخصص';
  const slotDate = location.state?.slotDate || '';
  const slotTime = location.state?.slotTime || '';

  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);

  const handleGatewayAction = async (gatewayStatus) => {
    setProcessing(true);
    try {
      const res = await paymentsApi.verifyPayment(authority, gatewayStatus);
      setResult({
        success: true,
        receipt: res.data.receipt,
        message: res.data.message,
      });
    } catch (err) {
      setResult({
        success: false,
        message: err.response?.data?.error || 'تراکنش ناموفق بود یا توسط کاربر لغو شد.',
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 py-12 px-4 flex items-center justify-center">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200/70 overflow-hidden">
        <div className="bg-gradient-to-l from-amber-400 to-yellow-500 px-8 py-5 flex items-center justify-between text-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/90 flex items-center justify-center shadow-sm">
              <CreditCard className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h1 className="text-base font-black">درگاه پرداخت الکترونیک (شبیه‌ساز زرین‌پال)</h1>
              <span className="text-[11px] font-semibold opacity-80">محیط تست امن پرداخت اینترنتی</span>
            </div>
          </div>
          <ShieldCheck className="w-7 h-7 text-slate-900/80" />
        </div>

        <div className="p-8">
          {!result ? (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">پذیرنده:</span>
                  <span className="font-bold text-slate-900">سامانه نوبت‌دهی دکترنوبت</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">بابت ویزیت:</span>
                  <span className="font-bold text-slate-800">{doctorName}</span>
                </div>
                {slotDate && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">زمان نوبت:</span>
                    <span className="font-semibold text-slate-700">
                      {slotDate} | ساعت {slotTime}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">شناسه تراکنش (Authority):</span>
                  <span dir="ltr" className="font-mono text-xs text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                    {authority}
                  </span>
                </div>
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                  <span className="font-bold text-slate-700">مبلغ قابل پرداخت:</span>
                  <span className="text-lg font-black text-blue-600">
                    {paymentData ? formatPrice(paymentData.amount) : 'تعرفه مصوب ویزیت'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => handleGatewayAction('OK')}
                  className="py-3.5 px-6 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {processing ? 'در حال پردازش...' : 'پرداخت موفق (تایید تراکنش)'}
                </button>

                <button
                  type="button"
                  disabled={processing}
                  onClick={() => handleGatewayAction('NOK')}
                  className="py-3.5 px-6 rounded-full bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-600 text-sm font-bold transition-all disabled:opacity-50 cursor-pointer"
                >
                  انصراف / پرداخت ناموفق
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center space-y-6">
              {result.success ? (
                <>
                  <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-slate-900">پرداخت با موفقیت انجام شد</h2>
                    <p className="text-sm text-slate-500 mt-1">{result.message}</p>
                  </div>

                  {result.receipt && (
                    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3 text-sm text-right">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">کد رهگیری نوبت:</span>
                        <span className="font-mono font-black text-blue-600 text-base">
                          {result.receipt.appointment_tracking_code}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">شماره پیگیری بانکی:</span>
                        <span className="font-mono font-bold text-slate-800">
                          {result.receipt.ref_id}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">مبلغ پرداخت‌شده:</span>
                        <span className="font-bold text-slate-900">
                          {formatPrice(result.receipt.amount)}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
                    <XCircle className="w-10 h-10" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-slate-900">پرداخت ناموفق بود</h2>
                    <p className="text-sm text-slate-500 mt-1">{result.message}</p>
                  </div>
                </>
              )}

              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="w-full py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-lg shadow-blue-600/25 inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>مشاهده نوبت‌های من در داشبورد</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}