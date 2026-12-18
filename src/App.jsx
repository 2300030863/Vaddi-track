import { Component, lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { LayoutDashboard, PlusCircle, Users, ArrowLeftRight, Wallet, Calculator, FileText, Settings, Menu, Moon, Sun, LogOut, Lock, KeyRound, X } from 'lucide-react';
import { api, store } from './lib.js';
import { Spinner, ToastContext } from './ui.jsx';
import Home from './pages/Home.jsx';
import Auth from './pages/Auth.jsx';
import AddTransaction from './pages/AddTransaction.jsx';
import { People, Person } from './pages/People.jsx';
import { Transactions, TransactionDetail } from './pages/Transactions.jsx';
import Payments from './pages/Payments.jsx';
import InterestCalculator from './pages/InterestCalculator.jsx';
import Reports from './pages/Reports.jsx';
import SettingsPage from './pages/Settings.jsx';
const Dashboard = lazy(() => import('./pages/Dashboard.jsx')); // keeps charts out of the first download

const NAV = [
  ['/', 'Dashboard', LayoutDashboard], ['/add', 'Add Transaction', PlusCircle], ['/people', 'People', Users], ['/transactions', 'Transactions', ArrowLeftRight],
  ['/payments', 'Payments', Wallet], ['/calculator', 'Interest Calculator', Calculator], ['/reports', 'Reports', FileText], ['/settings', 'Settings', Settings],
];
const TABS = [['/', 'Home', LayoutDashboard], ['/people', 'People', Users], ['/add', 'Add', PlusCircle], ['/transactions', 'Money', ArrowLeftRight]];

class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { hasError: false }; }
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[60dvh] items-center justify-center p-4">
          <div className="card max-w-sm space-y-3 text-center">
            <h2 className="text-xl font-extrabold text-[#0b2a4a] dark:text-white">Error 500</h2>
            <button className="btn-primary w-full" onClick={() => window.location.reload()}>Reload</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function PinLockScreen({ user, onUnlock, onSignOut }) {
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await api('/auth/pin/verify', { method: 'POST', body: { pin } });
      onUnlock();
    } catch (error) {
      setErr(error.message || 'Wrong Security PIN');
      setPin('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <form onSubmit={submit} className="card animate-fade-up w-full max-w-sm space-y-4 p-6 text-center sm:p-7">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-md shadow-emerald-600/25">
          <Lock className="size-5" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#0b2a4a] dark:text-white">VaddiTrack Locked</h1>
          <p className="mt-1 text-xs text-slate-500">Enter Security PIN for <strong className="text-slate-700 dark:text-slate-200">{user.name}</strong></p>
        </div>
        <div className="relative">
          <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input mt-0 pl-10 text-center text-lg font-bold tracking-[0.4em]"
            type="password"
            inputMode="numeric"
            autoFocus
            required
            maxLength={6}
            placeholder="••••"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
          />
        </div>
        {err && <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{err}</p>}
        <button className="btn-primary w-full" disabled={busy || (pin.length !== 4 && pin.length !== 6)}>
          {busy ? 'Unlocking…' : 'Unlock'}
        </button>
        <button type="button" onClick={onSignOut} className="w-full cursor-pointer text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white">
          Sign out instead
        </button>
      </form>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [locked, setLocked] = useState(false);
  const [checking, setChecking] = useState(Boolean(store.get('vt-token')));
  const [toasts, setToasts] = useState([]);
  const [menu, setMenu] = useState(false);
  const [dark, setDark] = useState(document.documentElement.classList.contains('dark'));
  const location = useLocation();

  const toast = useCallback((message, kind = 'ok') => {
    const key = Math.random();
    setToasts((t) => [...t, { key, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.key !== key)), 4500);
  }, []);
  const toggleTheme = () => {
    document.documentElement.classList.toggle('dark', !dark);
    store.set('vt-theme', !dark ? 'dark' : 'light');
    setDark(!dark);
  };
  const signIn = ({ token, user }) => {
    store.set('vt-token', token);
    try { sessionStorage.setItem('vt-pin-unlocked', user.id); } catch { /* ignore */ }
    setMenu(false);
    setLocked(false);
    setUser(user);
  };
  const signOut = () => {
    store.set('vt-token', null);
    try { sessionStorage.removeItem('vt-pin-unlocked'); } catch { /* ignore */ }
    setMenu(false);
    setLocked(false);
    setUser(null);
  };
  const lockApp = () => {
    try { sessionStorage.removeItem('vt-pin-unlocked'); } catch { /* ignore */ }
    setMenu(false);
    setLocked(true);
  };
  const unlockApp = () => {
    try { sessionStorage.setItem('vt-pin-unlocked', user.id); } catch { /* ignore */ }
    setLocked(false);
  };

  useEffect(() => {
    if (checking) {
      api('/auth/me').then((r) => {
        setUser(r.user);
        let unlocked = false;
        try { unlocked = sessionStorage.getItem('vt-pin-unlocked') === r.user.id; } catch { /* ignore */ }
        if (r.user.hasSecurityPin && !unlocked) setLocked(true);
      }).catch((e) => toast(e.message, 'error')).finally(() => setChecking(false));
    }
    const out = () => setUser(null);
    window.addEventListener('vt-signout', out);
    return () => window.removeEventListener('vt-signout', out);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setMenu(false); window.scrollTo(0, 0); }, [location.pathname]);

  const currentNav = NAV.find(([to]) => (to === '/' ? location.pathname === '/' || location.pathname === '/home' : location.pathname.startsWith(to)));
  const currentLabel = currentNav ? (currentNav[1] === 'Interest Calculator' ? 'Calculator' : currentNav[1] === 'Add Transaction' ? 'Add' : currentNav[1]) : 'Dashboard';

  const topLink = ([to, label, Icon]) => {
    const short = label === 'Interest Calculator' ? 'Calculator' : label === 'Add Transaction' ? 'Add' : label;
    return (
      <NavLink
        key={to}
        to={to}
        end={to === '/'}
        className={({ isActive }) => `flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all xl:text-[13px] ${isActive ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-700 ring-1 ring-emerald-500/40 dark:text-emerald-300 dark:ring-emerald-400/40' : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'}`}
      >
        <Icon className="size-3.5 shrink-0 opacity-80 xl:size-4" />
        <span>{short}</span>
      </NavLink>
    );
  };

  const mobileLink = ([to, label, Icon]) => {
    const short = label === 'Interest Calculator' ? 'Calculator' : label === 'Add Transaction' ? 'Add' : label;
    return (
      <NavLink key={to} to={to} end={to === '/'} onClick={() => setMenu(false)} className={({ isActive }) => `flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 text-sm font-medium transition-all ${isActive ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/15 text-emerald-700 ring-1 ring-emerald-500/40 dark:text-emerald-300 dark:ring-emerald-400/40' : 'text-slate-700 hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10'}`}>
        {({ isActive }) => (
          <>
            <span className="flex items-center gap-2.5 whitespace-nowrap">
              <Icon className="size-4 shrink-0" />
              <span>{short}</span>
            </span>
            {isActive && <span className="size-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <ToastContext.Provider value={toast}>
      {checking ? <Spinner /> : !user ? (
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/home" element={<Home />} />
          <Route path="/login" element={<Auth onSignIn={signIn} initialMode="login" />} />
          <Route path="/register" element={<Auth onSignIn={signIn} initialMode="register" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      ) : locked ? <PinLockScreen user={user} onUnlock={unlockApp} onSignOut={signOut} /> : (
        <div className="min-h-dvh">
          {/* Floating Pill Glassmorphic Navigation Bar */}
          <header className="no-print sticky top-3 z-30 mx-auto max-w-7xl px-3 pt-[env(safe-area-inset-top)] sm:px-6">
            <div className="flex items-center justify-between gap-2 rounded-full border border-white/70 bg-white/65 px-3 py-1.5 shadow-[0_8px_30px_rgba(15,23,42,0.08)] ring-1 ring-emerald-500/15 backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/75 dark:shadow-[0_8px_32px_rgba(0,0,0,0.45)]">
              <div className="flex min-w-0 items-center gap-2">
                <NavLink to="/" className="flex shrink-0 items-center gap-2 pl-0.5 font-extrabold tracking-tight text-[#0b2a4a] dark:text-white">
                  <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 text-sm font-extrabold text-white shadow-sm">₹</span>
                  <span className="text-sm font-bold xl:text-base">VaddiTrack</span>
                </NavLink>
                <span className="inline-flex items-center gap-1.5 truncate rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-500/25 lg:hidden dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/25">
                  <span className="size-1.5 shrink-0 rounded-full bg-emerald-400" />
                  <span className="truncate">{currentLabel}</span>
                </span>
              </div>

              <nav className="hidden items-center gap-0.5 lg:flex xl:gap-1" aria-label="Main navigation">
                {NAV.map(topLink)}
              </nav>

              <div className="flex shrink-0 items-center gap-1.5">
                {user.hasSecurityPin && (
                  <button
                    className="hidden size-9 cursor-pointer items-center justify-center rounded-full border border-slate-200/70 bg-slate-100/80 text-slate-600 transition hover:bg-white lg:flex dark:border-white/10 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/15"
                    onClick={lockApp}
                    title="Lock app"
                    aria-label="Lock app"
                  >
                    <Lock className="size-4" />
                  </button>
                )}
                <button
                  className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-slate-200/70 bg-slate-100/80 text-slate-700 transition hover:bg-white dark:border-white/10 dark:bg-white/10 dark:text-amber-300 dark:hover:bg-white/15"
                  onClick={toggleTheme}
                  aria-label="Toggle dark mode"
                  title={dark ? 'Light mode' : 'Dark mode'}
                >
                  {dark ? <Sun className="size-4 text-amber-300" /> : <Moon className="size-4 text-amber-500" />}
                </button>
                <button
                  className="hidden size-9 cursor-pointer items-center justify-center rounded-full border border-slate-200/70 bg-slate-100/80 text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 lg:flex dark:border-white/10 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                  onClick={signOut}
                  title={`Sign out (${user.name})`}
                  aria-label="Sign out"
                >
                  <LogOut className="size-4" />
                </button>
                <button
                  className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-slate-200/70 bg-slate-100/80 text-slate-700 transition hover:bg-white lg:hidden dark:border-white/10 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
                  onClick={() => setMenu((m) => !m)}
                  aria-label={menu ? 'Close menu' : 'Open menu'}
                >
                  {menu ? <X className="size-4" /> : <Menu className="size-4" />}
                </button>
              </div>
            </div>

            {/* Mobile Top Dropdown Menu */}
            {menu && (
              <>
                <div className="fixed inset-0 -z-10 bg-slate-950/35 backdrop-blur-xs lg:hidden" onClick={() => setMenu(false)} />
                <div className="animate-fade-up mt-2 rounded-2xl border border-white/70 bg-white/85 p-3 shadow-[0_12px_36px_rgba(15,23,42,0.14)] backdrop-blur-2xl lg:hidden dark:border-white/15 dark:bg-slate-900/90 dark:shadow-[0_12px_36px_rgba(0,0,0,0.55)]">
                  <div className="grid grid-cols-2 gap-1.5">
                    {NAV.map(mobileLink)}
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        {(user.name || 'U')[0].toUpperCase()}
                      </span>
                      <span className="truncate text-xs font-semibold text-slate-700 dark:text-slate-200">{user.name}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {user.hasSecurityPin && (
                        <button className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200/80 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:border-white/10 dark:text-slate-300" onClick={lockApp}>
                          <Lock className="size-3.5" /> Lock
                        </button>
                      )}
                      <button className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-rose-200/80 bg-rose-50/70 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:border-rose-500/20 dark:bg-rose-950/40 dark:text-rose-400" onClick={signOut}>
                        <LogOut className="size-3.5" /> Sign out
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </header>

          <main className="mx-auto max-w-7xl px-3.5 pt-5 pb-10 sm:p-6">
            <ErrorBoundary>
              <Suspense fallback={<Spinner />}>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/home" element={<Dashboard />} />
                  <Route path="/login" element={<Navigate to="/" replace />} />
                  <Route path="/register" element={<Navigate to="/" replace />} />
                  <Route path="/add" element={<AddTransaction />} />
                  <Route path="/people" element={<People />} />
                  <Route path="/people/:id" element={<Person />} />
                  <Route path="/transactions" element={<Transactions />} />
                  <Route path="/transactions/:id" element={<TransactionDetail />} />
                  <Route path="/payments" element={<Payments />} />
                  <Route path="/calculator" element={<InterestCalculator />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/settings" element={<SettingsPage user={user} onUser={setUser} onSignIn={signIn} onLock={lockApp} dark={dark} toggleTheme={toggleTheme} />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </ErrorBoundary>
          </main>
        </div>
      )}
      <div className="no-print pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-3" aria-live="polite">
        {toasts.map((t) => <div key={t.key} className={`animate-fade-up rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg backdrop-blur-sm ${t.kind === 'error' ? 'bg-rose-600/95 ring-1 ring-rose-400/30' : 'bg-emerald-700/95 ring-1 ring-emerald-400/30'}`}>{t.message}</div>)}
      </div>
    </ToastContext.Provider>
  );
}
