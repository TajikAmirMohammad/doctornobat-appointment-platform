import { useState } from 'react';
import { X, Phone, KeyRound, Lock, ArrowRight, Plus, User, UserPlus, Eye, EyeOff } from 'lucide-react';
import { authApi } from '../api/authApi';
import { useAuth } from '../context/AuthContext';

const IRAN_PHONE_REGEX = /^09[0-9]{9}$/;
// Only printable ASCII characters (English letters, numbers, symbols, no spaces or Persian)
const ASCII_PASSWORD_REGEX = /^[\x21-\x7E]*$/;

export default function AuthModal() {
  const { isAuthModalOpen, setIsAuthModalOpen, loginWithTokens } = useAuth();
  const [mode, setMode] = useState('otp'); // 'otp' | 'password' | 'register'
  const [step, setStep] = useState(1);

  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [keyboardWarning, setKeyboardWarning] = useState(false);
  const [showRegisterShortcut, setShowRegisterShortcut] = useState(false);

  if (!isAuthModalOpen) return null;

  const isPhoneValid = IRAN_PHONE_REGEX.test(phoneNumber);

  const handlePhoneChange = (e) => {
    const numericOnly = e.target.value.replace(/\D/g, '').slice(0, 11);
    setPhoneNumber(numericOnly);
    if (error) setError('');
    if (showRegisterShortcut) setShowRegisterShortcut(false);
  };

  const handlePasswordInput = (rawValue, setter) => {
    const sanitized = rawValue.replace(/[^\x21-\x7E]/g, '');
    if (sanitized.length !== rawValue.length) {
      setKeyboardWarning(true);
    } else {
      setKeyboardWarning(false);
    }
    setter(sanitized);
    if (error) setError('');
  };

  const resetForm = (keepPhone = false) => {
    setStep(1);
    if (!keepPhone) {
      setPhoneNumber('');
    }
    setFirstName('');
    setLastName('');
    setOtpCode('');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setError('');
    setKeyboardWarning(false);
    setShowRegisterShortcut(false);
  };

  const handleCloseModal = () => {
    resetForm(false);
    setMode('otp');
    setIsAuthModalOpen(false);
  };

  const handleSwitchMode = (newMode, keepPhone = false) => {
    setMode(newMode);
    resetForm(keepPhone);
  };

  const extractErrorMessage = (err, fallbackMsg) => {
    if (!err.response) {
      console.error('[Network Error]:', err);
      return 'ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کنید.';
    }

    if (err.response.status === 404 && !err.response.data?.error) {
      console.error('[API 404 Error]: Endpoint not found ->', err.config?.url);
      return 'سرویس مورد نظر در حال حاضر در دسترس نیست. لطفاً دقایقی دیگر تلاش کنید.';
    }

    const data = err.response.data;
    if (typeof data === 'string') return data;
    if (data?.error) return data.error;
    if (data?.detail) return data.detail;
    if (data?.non_field_errors?.[0]) return data.non_field_errors[0];

    if (data && typeof data === 'object') {
      const firstKey = Object.keys(data)[0];
      if (firstKey && Array.isArray(data[firstKey]) && data[firstKey].length > 0) {
        return data[firstKey][0];
      }
    }
    return fallbackMsg;
  };

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!isPhoneValid) {
      setError('شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود (مثلاً 09123456789).');
      return;
    }
    setError('');
    setShowRegisterShortcut(false);
    setLoading(true);
    try {
      await authApi.sendOTP(phoneNumber);
      setStep(2);
    } catch (err) {
      const msg = extractErrorMessage(err, 'خطا در ارسال کد تایید.');
      setError(msg);
      if (err.response?.status === 404) {
        setShowRegisterShortcut(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (otpCode.length !== 5) {
      setError('کد تایید باید دقیقاً ۵ رقم باشد.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await authApi.verifyOTP(phoneNumber, otpCode);
      await loginWithTokens(res.data.tokens, res.data.user);
      resetForm(false);
      setMode('otp');
    } catch (err) {
      setError(extractErrorMessage(err, 'کد وارد شده نامعتبر یا منقضی شده است.'));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    if (!isPhoneValid) {
      setError('شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.');
      return;
    }
    if (!ASCII_PASSWORD_REGEX.test(password) || !password) {
      setError('رمز عبور باید فقط شامل حروف انگلیسی، اعداد و نمادها باشد.');
      return;
    }
    setError('');
    setShowRegisterShortcut(false);
    setLoading(true);
    try {
      const res = await authApi.loginWithPassword(phoneNumber, password);
      await loginWithTokens(res.data.tokens, res.data.user);
      resetForm(false);
      setMode('otp');
    } catch (err) {
      const msg = extractErrorMessage(err, 'شماره موبایل یا رمز عبور اشتباه است.');
      setError(msg);
      if (msg.includes('یافت نشد')) {
        setShowRegisterShortcut(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!isPhoneValid) {
      setError('شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.');
      return;
    }
    if (!ASCII_PASSWORD_REGEX.test(password)) {
      setError('رمز عبور باید فقط شامل حروف انگلیسی، اعداد و نمادهای مجاز باشد.');
      return;
    }
    if (password.length < 8) {
      setError('رمز عبور باید حداقل ۸ کاراکتر باشد.');
      return;
    }
    if (password !== confirmPassword) {
      setError('رمز عبور و تکرار آن یکسان نیستند.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await authApi.register({
        first_name: firstName,
        last_name: lastName,
        phone_number: phoneNumber,
        password,
        confirm_password: confirmPassword,
      });
      await loginWithTokens(res.data.tokens, res.data.user);
      resetForm(false);
      setMode('otp');
    } catch (err) {
      setError(extractErrorMessage(err, 'خطا در ایجاد حساب کاربری. لطفاً اطلاعات را بررسی کنید.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={handleCloseModal}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-7 my-auto"
      >
        <button
          type="button"
          onClick={handleCloseModal}
          className="absolute top-5 left-5 p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/25 mb-2.5">
            {mode === 'register' ? (
              <UserPlus className="w-5 h-5" />
            ) : (
              <Plus className="w-6 h-6 stroke-[2.8]" />
            )}
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            {mode === 'register' ? 'ایجاد حساب کاربری جدید' : 'ورود به حساب دکترنوبت'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {mode === 'register'
              ? 'مشخصات خود را وارد کنید تا حساب کاربری شما ساخته شود'
              : 'برای رزرو نوبت یا مدیریت مطب وارد شوید'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-full mb-5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => handleSwitchMode('otp')}
            className={`py-2 rounded-full transition-all cursor-pointer ${
              mode === 'otp' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'
            }`}
          >
            ورود پیامکی
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('password')}
            className={`py-2 rounded-full transition-all cursor-pointer ${
              mode === 'password' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'
            }`}
          >
            ورود با رمز
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('register')}
            className={`py-2 rounded-full transition-all cursor-pointer ${
              mode === 'register' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'
            }`}
          >
            ثبت‌نام
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-red-50 border border-red-100 text-red-600 text-xs font-medium text-center space-y-2">
            <p>{error}</p>
            {showRegisterShortcut && (
              <button
                type="button"
                onClick={() => handleSwitchMode('register', true)}
                className="inline-block px-4 py-1.5 rounded-full bg-blue-600 text-white text-[11px] font-bold hover:bg-blue-700 transition-colors cursor-pointer"
              >
                ایجاد حساب کاربری با این شماره
              </button>
            )}
          </div>
        )}

        {keyboardWarning && (
          <div className="mb-3 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-medium text-center">
            لطفاً صفحه‌کلید خود را به انگلیسی تغییر دهید (فقط کاراکترهای انگلیسی مجاز است).
          </div>
        )}

        {mode === 'otp' && step === 1 && (
          <form onSubmit={handleSendOTP} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">شماره موبایل ثبت‌شده</label>
                <span className="text-[11px] text-slate-400">{phoneNumber.length} / ۱۱ رقم</span>
              </div>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute right-4 top-3.5" />
                <input
                  type="tel"
                  dir="ltr"
                  maxLength={11}
                  placeholder="09123456789"
                  value={phoneNumber}
                  onChange={handlePhoneChange}
                  required
                  className="w-full pr-11 pl-4 py-3 rounded-2xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none text-sm text-left"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading || !isPhoneValid}
              className="w-full py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-lg shadow-blue-600/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? 'در حال بررسی و ارسال...' : 'دریافت کد ورود'}
            </button>
          </form>
        )}

        {mode === 'otp' && step === 2 && (
          <form onSubmit={handleVerifyOTP} className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
              <span>کد ۵ رقمی به {phoneNumber} ارسال شد</span>
              <button
                type="button"
                onClick={() => { setStep(1); setOtpCode(''); setError(''); }}
                className="text-blue-600 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" /> ویرایش
              </button>
            </div>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute right-4 top-3.5" />
              <input
                type="text"
                dir="ltr"
                maxLength={5}
                placeholder="-----"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
                required
                className="w-full pr-11 pl-4 py-3 rounded-2xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none text-center tracking-[0.5em] font-bold text-base"
              />
            </div>
            <button
              type="submit"
              disabled={loading || otpCode.length !== 5}
              className="w-full py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-lg shadow-blue-600/25 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'در حال بررسی...' : 'تایید و ورود'}
            </button>
          </form>
        )}

        {mode === 'password' && (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">شماره موبایل</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute right-4 top-3.5" />
                <input
                  type="tel"
                  dir="ltr"
                  maxLength={11}
                  placeholder="09123456789"
                  value={phoneNumber}
                  onChange={handlePhoneChange}
                  required
                  className="w-full pr-11 pl-4 py-3 rounded-2xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none text-sm text-left"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">رمز عبور</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute right-4 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => handlePasswordInput(e.target.value, setPassword)}
                  required
                  className="w-full pr-11 pl-10 py-3 rounded-2xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none text-sm text-left"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3.5 top-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading || !isPhoneValid}
              className="w-full py-3.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-lg shadow-blue-600/25 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'در حال ورود...' : 'ورود به حساب'}
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">نام</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                  <input
                    type="text"
                    placeholder="مثلاً: علی"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                    className="w-full pr-10 pl-3 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">نام خانوادگی</label>
                <input
                  type="text"
                  placeholder="مثلاً: رضایی"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">شماره موبایل</label>
                <span className="text-[11px] text-slate-400">{phoneNumber.length} / ۱۱ رقم</span>
              </div>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                <input
                  type="tel"
                  dir="ltr"
                  maxLength={11}
                  placeholder="09123456789"
                  value={phoneNumber}
                  onChange={handlePhoneChange}
                  required
                  className="w-full pr-10 pl-3.5 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs text-left"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">رمز عبور (حداقل ۸ کاراکتر انگلیسی)</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => handlePasswordInput(e.target.value, setPassword)}
                  required
                  className="w-full pr-10 pl-9 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs text-left"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">تکرار رمز عبور</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  dir="ltr"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => handlePasswordInput(e.target.value, setConfirmPassword)}
                  required
                  className="w-full pr-10 pl-9 py-2.5 rounded-2xl border border-slate-200 focus:border-blue-600 outline-none text-xs text-left"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute left-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !isPhoneValid}
              className="w-full py-3 mt-1 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-lg shadow-blue-600/25 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'در حال ایجاد حساب...' : 'ثبت‌نام و ورود به سامانه'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}