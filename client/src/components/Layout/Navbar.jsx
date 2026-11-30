import React, { useState, useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { ThemeContext } from '../../context/ThemeContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useContext(ThemeContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [sheetOpen, setSheetOpen] = useState(false); // ✅ bottom sheet instead of drawer

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // ===== DESKTOP ITEMS (unchanged) =====
  const desktopNavItems = [
    { name: 'Dashboard', path: '/dashboard', icon: '📊' },
    { name: 'Applications', path: '/applications', icon: '📋' },
    { name: 'Profile', path: '/profile', icon: '👤' },
    { name: 'Resume Analyzer', path: '/resume-analyzer', icon: '✨' },
    { name: 'ATS Check', path: '/ats-checker', icon: '🔍' },
    { name: 'Mock Interview', path: '/mock-interview', icon: '🎭' },
    { name: 'History', path: '/history', icon: '📈' },
    { name: 'About', path: '/about', icon: '🌿' },
  ];

  // ===== MOBILE: 4 side tabs + center FAB =====
  const mobileSideTabs = [
    { name: 'Home', path: '/dashboard', icon: '📊' },
    { name: 'Apps', path: '/applications', icon: '📋' },
    { name: 'History', path: '/history', icon: '📈' },
    { name: 'Profile', path: '/profile', icon: '👤' },
  ];

  // ===== MOBILE: bottom-sheet secondary links =====
  const sheetItems = [
    { name: 'Resume Analyzer', path: '/resume-analyzer', icon: '✨' },
    { name: 'ATS Check', path: '/ats-checker', icon: '🔍' },
    { name: 'PacoBoard', path: '/paco-board', icon: '🏆' },
    { name: 'Analytics', path: '/analytics', icon: '📉' },
    { name: 'About Us', path: '/about', icon: '🌿' },
    { name: 'Bug Reports', path: '/errors', icon: '🐛' },
  ];

  const isActive = (path) => location.pathname === path;

  const getLinkClass = (path) => {
    const active = isActive(path);
    return `px-2 xl:px-2.5 py-1.5 text-xs xl:text-sm font-medium rounded-lg transition flex items-center gap-1 whitespace-nowrap shrink-0 ${
      active
        ? 'text-green-600 dark:text-green-400 border-b-2 border-green-500 bg-green-50 dark:bg-green-900/20'
        : 'text-gray-600 dark:text-gray-400 hover:text-green-600 dark:hover:text-green-400'
    }`;
  };

  return (
    <>
      {/* ==================== DESKTOP NAVBAR (UNCHANGED) ==================== */}
      <nav className="hidden md:block bg-white dark:bg-slate-900 border-b border-gray-200/50 dark:border-slate-800 sticky top-0 z-40 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 gap-3">
            <Link to="/dashboard" className="flex items-center gap-2 shrink-0 whitespace-nowrap">
              <div className="w-9 h-9 bg-green-500 dark:bg-green-600 rounded-xl flex items-center justify-center shadow-md shrink-0">
                <span className="text-lg">🌿</span>
              </div>
              <span className="font-serif font-bold text-lg xl:text-xl text-gray-900 dark:text-white transition-colors">
                Shortlisted AI
              </span>
            </Link>

            <div className="flex items-center gap-0.5 xl:gap-1 overflow-x-auto hide-scrollbar min-w-0">
              {desktopNavItems.map((item) => (
                <Link key={item.path} to={item.path} className={getLinkClass(item.path)}>
                  {item.icon} {item.name}
                </Link>
              ))}
              {user?.isAdmin && (
                <>
                  <Link to="/admin/analytics" className={getLinkClass('/admin/analytics')}>🧠 Analytics</Link>
                  <Link to="/admin/errors" className={getLinkClass('/admin/errors')}>🐛 Errors</Link>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
              {user && (
                <span className="text-xs xl:text-sm text-gray-600 dark:text-gray-400 hidden xl:block">
                  Hi, {(user.fullName || user.name)?.split(' ')[0]}
                </span>
              )}
              <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition text-gray-600 dark:text-gray-400 shrink-0">
                {isDark ? '☀️' : '🌙'}
              </button>
              <button onClick={handleLogout} className="px-3 py-2 text-xs xl:text-sm font-medium text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition flex items-center gap-1 shrink-0 whitespace-nowrap">
                🚪 Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* ==================== MOBILE: GLASS TOP BAR ==================== */}
      <header className="md:hidden sticky top-0 z-40 px-4 py-3 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-b border-white/40 dark:border-slate-800/60">
        <div className="flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg shadow-green-500/30">
              <span className="text-base">🌿</span>
            </div>
            <span className="font-serif font-bold text-gray-900 dark:text-white">Shortlisted <span className="text-green-500">AI</span></span>
          </Link>

          {/* Avatar button opens bottom sheet */}
          <button
            onClick={() => setSheetOpen(true)}
            className="relative w-9 h-9 rounded-full bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center text-sm font-bold text-gray-700 dark:text-gray-200 ring-2 ring-green-500/40 active:scale-95 transition"
          >
            {(user?.name || 'U')?.charAt(0).toUpperCase()}
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white dark:border-slate-900 rounded-full" />
          </button>
        </div>
      </header>

      {/* ==================== MOBILE: FLOATING PILL DOCK + CENTER FAB ==================== */}
      <div className="md:hidden fixed bottom-4 left-4 right-4 z-40">
        <div className="relative flex items-center justify-between h-16 px-3 rounded-3xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl border border-white/50 dark:border-slate-700/60 shadow-2xl shadow-black/20">
          {/* Left 2 tabs */}
          {mobileSideTabs.slice(0, 2).map((tab) => (
            <DockTab key={tab.path} tab={tab} active={isActive(tab.path)} onClick={() => navigate(tab.path)} />
          ))}

          {/* Center glowing FAB */}
          <button
            onClick={() => navigate('/mock-interview')}
            className={`relative -mt-8 w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-xl transition-transform active:scale-90 ${
              isActive('/mock-interview')
                ? 'bg-gradient-to-br from-green-400 to-emerald-600 ring-4 ring-green-500/30 scale-105'
                : 'bg-gradient-to-br from-green-500 to-emerald-600'
            }`}
            aria-label="Start Interview"
          >
            <span className="absolute inset-0 rounded-2xl bg-green-500/40 blur-md animate-pulse" />
            <span className="relative">🎭</span>
          </button>

          {/* Right 2 tabs */}
          {mobileSideTabs.slice(2).map((tab) => (
            <DockTab key={tab.path} tab={tab} active={isActive(tab.path)} onClick={() => navigate(tab.path)} />
          ))}
        </div>
      </div>

      {/* ==================== MOBILE: SLIDE-UP BOTTOM SHEET ==================== */}
      <AnimatePresence>
        {sheetOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSheetOpen(false)}
              className="md:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="md:hidden fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-800 shadow-2xl max-h-[80vh] overflow-y-auto"
            >
              {/* Drag handle */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-12 h-1.5 rounded-full bg-gray-300 dark:bg-slate-700" />
              </div>

              {/* Header */}
              <div className="px-6 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-white font-bold">
                    {(user?.name || 'U')?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{user?.name || 'Guest'}</p>
                    <p className="text-xs text-gray-500">{user?.email || 'Signed in'}</p>
                  </div>
                </div>
                <button onClick={() => setSheetOpen(false)} className="p-2 text-gray-500 text-xl">✕</button>
              </div>

              {/* Secondary links */}
              <div className="px-4 pb-2 grid grid-cols-2 gap-2">
                {sheetItems.map((item) => (
                  <button
                    key={item.path}
                    onClick={() => { navigate(item.path); setSheetOpen(false); }}
                    className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-gray-50 dark:bg-slate-800/60 text-gray-700 dark:text-gray-200 active:scale-95 transition"
                  >
                    <span className="text-xl">{item.icon}</span>
                    <span className="text-sm font-semibold">{item.name}</span>
                  </button>
                ))}
              </div>

              {user?.isAdmin && (
                <div className="px-4 pb-2 grid grid-cols-2 gap-2">
                  <button onClick={() => { navigate('/admin/analytics'); setSheetOpen(false); }} className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-gray-50 dark:bg-slate-800/60 text-gray-700 dark:text-gray-200 active:scale-95 transition">
                    <span className="text-xl">🧠</span><span className="text-sm font-semibold">Analytics</span>
                  </button>
                  <button onClick={() => { navigate('/admin/errors'); setSheetOpen(false); }} className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-gray-50 dark:bg-slate-800/60 text-gray-700 dark:text-gray-200 active:scale-95 transition">
                    <span className="text-xl">🐛</span><span className="text-sm font-semibold">Errors</span>
                  </button>
                </div>
              )}

              {/* Footer actions */}
              <div className="px-4 pb-8 pt-2 space-y-2 border-t border-gray-100 dark:border-slate-800 mt-2">
                <button onClick={() => { toggleTheme(); setSheetOpen(false); }} className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-gray-50 dark:bg-slate-800/60 text-gray-700 dark:text-gray-200 active:scale-95 transition">
                  <span className="text-xl">{isDark ? '☀️' : '🌙'}</span>
                  <span className="text-sm font-semibold">{isDark ? 'Light Mode' : 'Dark Mode'}</span>
                </button>
                <button onClick={() => { handleLogout(); setSheetOpen(false); }} className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 active:scale-95 transition">
                  <span className="text-xl">🚪</span>
                  <span className="text-sm font-semibold">Logout</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

/* ===== Reusable dock tab with sliding indicator ===== */
const DockTab = ({ tab, active, onClick }) => (
  <button onClick={onClick} className="relative flex flex-col items-center justify-center gap-0.5 w-16 h-full">
    {active && (
      <motion.span
        layoutId="dock-active"
        className="absolute inset-0 rounded-2xl bg-green-500/15"
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      />
    )}
    <span className={`relative text-xl transition-transform ${active ? 'scale-110' : ''}`}>{tab.icon}</span>
    <span className={`relative text-[10px] font-semibold ${active ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'}`}>
      {tab.name}
    </span>
  </button>
);

export default Navbar;