import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Plus, LogOut, Calendar, Stethoscope } from 'lucide-react';
import { useAuth } from '../../modules/accounts/context/AuthContext';
import { toPersianDigits } from '../utils/formatters';

export default function Navbar() {
  const { user, setIsAuthModalOpen, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('home');
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  // Sync active tab with current route
  useEffect(() => {
    if (location.pathname.startsWith('/doctors')) {
      setActiveSection('doctors');
    } else if (location.pathname === '/') {
      if (location.hash === '#specialties') {
        setActiveSection('specialties');
      } else {
        setActiveSection('home');
      }
    } else {
      setActiveSection('');
    }
  }, [location.pathname, location.hash]);

  const handleHomeClick = () => {
    setActiveSection('home');
    if (location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSpecialtiesClick = (e) => {
    e.preventDefault();
    setActiveSection('specialties');

    const scrollToSection = () => {
      const el = document.getElementById('specialties');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    };

    if (location.pathname === '/') {
      scrollToSection();
    } else {
      navigate('/#specialties');
      setTimeout(scrollToSection, 150);
    }
  };

  const handleConfirmLogout = () => {
    setIsLogoutModalOpen(false);
    logout();
  };

  const getNavItemClass = (sectionName) =>
    activeSection === sectionName
      ? 'text-blue-600 font-bold transition-colors'
      : 'text-slate-600 font-medium hover:text-blue-600 transition-colors';

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <Link to="/" onClick={handleHomeClick} className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-600/20 group-hover:scale-105 transition-transform">
              <Plus className="w-6 h-6 stroke-[2.8]" />
            </div>
            <span className="text-xl font-extrabold text-slate-900 tracking-tight">
              دکتر<span className="text-blue-600">نوبت</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm">
            <Link to="/" onClick={handleHomeClick} className={getNavItemClass('home')}>
              صفحه اصلی
            </Link>
            <Link to="/doctors" className={getNavItemClass('doctors')}>
              جستجوی پزشکان
            </Link>
            <a
              href="#specialties"
              onClick={handleSpecialtiesClick}
              className={`${getNavItemClass('specialties')} cursor-pointer`}
            >
              تخصص‌های پزشکی
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <Link
                  to={user.role === 'DOCTOR' ? '/doctor-panel' : '/dashboard'}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-100 hover:bg-slate-200/70 text-slate-800 text-sm font-medium transition-colors"
                >
                  {user.role === 'DOCTOR' ? (
                    <Stethoscope className="w-4 h-4 text-blue-600" />
                  ) : (
                    <Calendar className="w-4 h-4 text-blue-600" />
                  )}
                  <span>
                    {user.first_name
                      ? `${user.first_name} ${user.last_name}`
                      : toPersianDigits(user.phone_number)}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setIsLogoutModalOpen(true)}
                  title="خروج از حساب"
                  className="p-2.5 rounded-full text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(true)}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-700 hover:text-blue-600 transition-colors cursor-pointer"
                >
                  ورود / ثبت‌نام
                </button>
                <Link
                  to="/doctors"
                  className="px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-md shadow-blue-600/25 transition-all"
                >
                  رزرو نوبت
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Centered Logout Confirmation Modal */}
      {isLogoutModalOpen && (
        <div
          onClick={() => setIsLogoutModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-3xl p-7 shadow-2xl border border-slate-100 text-center space-y-5"
          >
            <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <LogOut className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-slate-900">
                خروج از حساب کاربری
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                آیا مطمئن هستید که می‌خواهید از حساب کاربری خود خارج شوید؟
              </p>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleConfirmLogout}
                className="flex-1 py-3 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-600/20 transition-all cursor-pointer"
              >
                بله، خروج
              </button>
              <button
                type="button"
                onClick={() => setIsLogoutModalOpen(false)}
                className="flex-1 py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}