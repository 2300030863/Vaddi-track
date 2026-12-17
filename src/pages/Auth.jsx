import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail, MapPin, Phone, ShieldCheck, Sparkles, TrendingUp, User } from 'lucide-react';
import { api } from '../lib.js';
import { useToast } from '../ui.jsx';

function OtpBoxes({ value, onChange, disabled }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  const setAt = (index, char) => {
    const next = [...digits];
    next[index] = char;
    onChange(next.join(''));
  };

  const handleChange = (i, e) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) return setAt(i, '');
    if (raw.length > 1) {
      const pasted = raw.slice(0, 6);
      onChange(pasted);
      refs.current[Math.min(pasted.length, 5)]?.focus();
      return;
    }
    setAt(i, raw);
    if (i < 5) refs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      refs.current[i - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && i > 0) {
      refs.current[i - 1]?.focus();
    } else if (e.key === 'ArrowRight' && i < 5) {
      refs.current[i + 1]?.focus();
    }
  };

  return (
    <div className="grid grid-cols-6 gap-1.5 sm:gap-2" onPaste={(e) => {
      const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
      if (text) {
        e.preventDefault();
        onChange(text);
        refs.current[Math.min(text.length, 5)]?.focus();
      }
    }}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          disabled={disabled}
          value={d}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          aria-label={`OTP digit ${i + 1}`}
          className="h-11 w-full rounded-xl border border-slate-200 bg-white text-center text-base font-bold text-[#0b2a4a] shadow-xs transition outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 sm:h-12 sm:text-lg dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-emerald-400"
        />
      ))}
    </div>
  );
}

function PasswordInput({ label, labelRight, value, onChange, placeholder, autoComplete, minLength, required = true }) {
  const [show, setShow] = useState(false);
  return (
    <div className="label">
      <div className="flex items-center justify-between">
        <span>{label}</span>
        {labelRight}
      </div>
      <div className="relative mt-1.5">
        <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
        <input
          className="input mt-0 pr-10 pl-10"
          type={show ? 'text' : 'password'}
          required={required}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={72}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Hide password' : 'Show password'}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </div>
  );
}

function strengthScore(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

export default function Auth({ onSignIn, initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'forgot'
  const [regStep, setRegStep] = useState('details'); // 'details' | 'otp' | 'security'
  const [forgotStep, setForgotStep] = useState('email'); // 'email' | 'otp' | 'reset'
  const [form, setForm] = useState({
    name: '', mobile: '', email: '', dob: '', village: '', mandal: '', district: '', state: '', pinCode: '',
    password: '', confirmPassword: '', securityPin: '',
  });
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  useEffect(() => {
    setMode(initialMode);
    setRegStep('details');
    setForgotStep('email');
  }, [initialMode]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const switchMode = (next) => {
    setMode(next);
    setRegStep('details');
    setForgotStep('email');
    setOtp('');
    setDevOtp('');
  };

  async function requestOtp(purpose) {
    setBusy(true);
    try {
      const res = await api('/auth/send-otp', { method: 'POST', body: { email: form.email, purpose } });
      setDevOtp(res.devOtp || '');
      setCooldown(60);
      toast(res.message || 'OTP sent to your email');
      return true;
    } catch (err) {
      toast(err.message, 'error');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api('/auth/login', { method: 'POST', body: { email: form.email, password: form.password } });
      onSignIn(res);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleRegisterSendOtp(e) {
    e.preventDefault();
    if (await requestOtp('register')) {
      setOtp('');
      setRegStep('otp');
    }
  }

  async function handleRegisterVerifyOtp(e) {
    e.preventDefault();
    if (otp.length !== 6) return toast('Enter the 6-digit OTP', 'error');
    setBusy(true);
    try {
      await api('/auth/verify-otp', { method: 'POST', body: { email: form.email, otp, purpose: 'register' } });
      toast('Email verified! Now set your password.');
      setRegStep('security');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleRegisterCreate(e) {
    e.preventDefault();
    if (form.password !== form.confirmPassword) return toast('Passwords do not match', 'error');
    if (form.securityPin && !/^(\d{4}|\d{6})$/.test(form.securityPin)) {
      return toast('Security PIN must be 4 or 6 digits', 'error');
    }
    setBusy(true);
    try {
      const res = await api('/auth/register', {
        method: 'POST',
        body: {
          name: form.name,
          mobile: form.mobile,
          email: form.email,
          dob: form.dob || null,
          village: form.village,
          mandal: form.mandal,
          district: form.district,
          state: form.state,
          pinCode: form.pinCode,
          password: form.password,
          securityPin: form.securityPin,
          otp,
        },
      });
      toast('Account created successfully');
      onSignIn(res);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotEmail(e) {
    e.preventDefault();
    if (await requestOtp('reset')) {
      setOtp('');
      setForgotStep('otp');
    }
  }

  async function handleForgotVerifyOtp(e) {
    e.preventDefault();
    if (otp.length !== 6) return toast('Enter the 6-digit OTP', 'error');
    setBusy(true);
    try {
      await api('/auth/verify-otp', { method: 'POST', body: { email: form.email, otp, purpose: 'reset' } });
      toast('OTP verified');
      setForgotStep('reset');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    if (form.password !== form.confirmPassword) return toast('Passwords do not match', 'error');
    setBusy(true);
    try {
      const res = await api('/auth/reset-password', {
        method: 'POST',
        body: { email: form.email, otp, newPassword: form.password },
      });
      toast(res.message || 'Password reset successfully');
      setForm((f) => ({ ...f, password: '', confirmPassword: '' }));
      switchMode('login');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  const score = strengthScore(form.password);
  const strengthLabels = ['Too weak', 'Fair', 'Good', 'Strong', 'Very strong'];
  const strengthColors = ['bg-rose-500', 'bg-amber-500', 'bg-yellow-500', 'bg-emerald-500', 'bg-emerald-600'];

  return (
    <div className="grid min-h-dvh bg-white lg:grid-cols-2 dark:bg-slate-950">
      {/* Left Showcase Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#06182c] via-[#0b2a4a] to-[#08382c] p-12 text-white lg:flex xl:p-16">
        <div className="pointer-events-none absolute -top-28 -left-28 size-96 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-28 -bottom-28 size-96 rounded-full bg-sky-500/15 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:24px_24px]" />

        <Link to="/" className="relative z-10 flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-xl font-extrabold text-white shadow-lg shadow-emerald-500/30">₹</div>
          <div>
            <span className="text-xl font-extrabold tracking-tight">VaddiTrack</span>
            <p className="text-xs text-emerald-300/90">Indian Interest &amp; Money Manager</p>
          </div>
        </Link>

        <div className="relative z-10 my-auto max-w-md py-10">
          <h2 className="text-4xl leading-[1.15] font-extrabold tracking-tight">
            Track every rupee.<br />
            <span className="text-emerald-400">Master your vaddi.</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            Built for Indian lending and borrowing—accurate to the paisa with daily &amp; monthly compounding, instant receipts, and clear reports.
          </p>

          <div className="mt-9 space-y-5">
            {[
              [TrendingUp, 'Exact Vaddi & % Math', '₹ per ₹100/month or annual % with 365-day precision.'],
              [CheckCircle2, 'Interest-First Ledger', 'Track partial payments, excess amounts, and printable PDF receipts.'],
              [ShieldCheck, 'OTP-Secured Account', 'Verified sign-up, instant password recovery, and private backups.'],
            ].map(([Icon, title, desc]) => (
              <div key={title} className="flex items-start gap-3.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-emerald-300 ring-1 ring-white/15">
                  <Icon className="size-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold">{title}</div>
                  <div className="text-xs text-slate-300/80">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 max-w-md rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>Sample Vaddi Ledger</span>
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-semibold text-emerald-300">Active</span>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="text-2xl font-extrabold tabular-nums">₹1,00,000</div>
            <div className="text-xs font-semibold text-emerald-400">₹2 / ₹100 · +₹24,000/yr</div>
          </div>
        </div>
      </div>

      {/* Right Auth Panel — centered vertically & horizontally */}
      <div className="flex flex-col items-center justify-center bg-slate-50 p-3.5 sm:p-10 dark:bg-slate-950">
        <div className="w-full max-w-[420px] rounded-2xl border border-slate-200/90 bg-white p-5 shadow-lg shadow-slate-200/60 sm:p-8 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/30">
          <div className="mb-4 flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-[#0b2a4a] dark:text-slate-400 dark:hover:text-white">
              <ArrowLeft className="size-3.5" /> Back to Home
            </Link>
          </div>
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-lg font-extrabold text-white shadow-md shadow-emerald-600/25">₹</div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#0b2a4a] dark:text-white">VaddiTrack</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">Indian interest &amp; money manager</p>
            </div>
          </div>

          {mode !== 'forgot' ? (
            <div className="mb-7 grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`cursor-pointer rounded-lg py-2 text-sm font-semibold transition ${mode === 'login' ? 'bg-white text-[#0b2a4a] shadow-xs dark:bg-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`cursor-pointer rounded-lg py-2 text-sm font-semibold transition ${mode === 'register' ? 'bg-white text-[#0b2a4a] shadow-xs dark:bg-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}
              >
                Create account
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="mb-6 inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-[#0b2a4a] dark:text-slate-400 dark:hover:text-white"
            >
              <ArrowLeft className="size-4" /> Back to Sign in
            </button>
          )}

          {/* SIGN IN */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="animate-fade-up space-y-5">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-[#0b2a4a] dark:text-white">Welcome back</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Sign in to view your ledger and repayments.</p>
              </div>
              <label className="label">
                Email address
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                  <input className="input mt-0 pl-10" type="email" required autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
              </label>
              <PasswordInput
                label="Password"
                labelRight={
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="cursor-pointer text-xs font-semibold text-emerald-700 transition hover:text-emerald-600 dark:text-emerald-400"
                  >
                    Forgot password?
                  </button>
                }
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                autoComplete="current-password"
              />
              <button className="btn-primary w-full" disabled={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
              <p className="pt-2 text-center text-xs text-slate-400">
                New to VaddiTrack?{' '}
                <button type="button" onClick={() => switchMode('register')} className="cursor-pointer font-semibold text-emerald-700 hover:underline dark:text-emerald-400">
                  Create an account
                </button>
              </p>
            </form>
          )}

          {/* CREATE ACCOUNT - STEP 1 (PERSONAL DETAILS) */}
          {mode === 'register' && regStep === 'details' && (
            <form onSubmit={handleRegisterSendOtp} className="animate-fade-up space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight text-[#0b2a4a] dark:text-white">Personal Information</h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Step 1 of 3 · Verify your email with OTP</p>
                </div>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">1 / 3</span>
              </div>

              <label className="label">
                Full Name <span className="text-rose-500">*</span>
                <div className="relative mt-1">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                  <input className="input mt-0 pl-10" type="text" required maxLength={80} autoComplete="name" placeholder="e.g. Ramesh Kumar" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="label">
                  Mobile Number <span className="text-xs font-normal text-slate-400">(Optional)</span>
                  <div className="relative mt-1">
                    <Phone className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                    <input className="input mt-0 pl-10" type="tel" autoComplete="tel" placeholder="9876543210" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
                  </div>
                </label>
                <label className="label">
                  Date of Birth <span className="text-xs font-normal text-slate-400">(Optional)</span>
                  <div className="relative mt-1">
                    <Calendar className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                    <input className="input mt-0 pl-10" type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
                  </div>
                </label>
              </div>

              <label className="label">
                Email Address <span className="text-rose-500">*</span>
                <div className="relative mt-1">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                  <input className="input mt-0 pl-10" type="email" required autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="label text-xs">Village / Town
                  <input className="input mt-1 min-h-10 text-sm" type="text" maxLength={120} placeholder="Village / Town" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} />
                </label>
                <label className="label text-xs">Mandal
                  <input className="input mt-1 min-h-10 text-sm" type="text" maxLength={120} placeholder="Mandal" value={form.mandal} onChange={(e) => setForm({ ...form, mandal: e.target.value })} />
                </label>
                <label className="label text-xs">District
                  <input className="input mt-1 min-h-10 text-sm" type="text" maxLength={120} placeholder="District" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
                </label>
                <label className="label text-xs">State
                  <input className="input mt-1 min-h-10 text-sm" type="text" maxLength={120} placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                </label>
              </div>

              <label className="label text-xs">
                PIN Code
                <div className="relative mt-1">
                  <MapPin className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                  <input className="input mt-0 min-h-10 pl-10 text-sm" type="text" inputMode="numeric" maxLength={6} pattern="(\d{6})?" placeholder="6-digit PIN Code" value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value.replace(/\D/g, '').slice(0, 6) })} />
                </div>
              </label>

              <button className="btn-primary w-full" disabled={busy}>
                {busy ? 'Sending OTP…' : 'Send OTP'}
              </button>
            </form>
          )}

          {/* CREATE ACCOUNT - STEP 2 (EMAIL OTP VERIFICATION) */}
          {mode === 'register' && regStep === 'otp' && (
            <form onSubmit={handleRegisterVerifyOtp} className="animate-fade-up space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight text-[#0b2a4a] dark:text-white">Verify your email</h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Step 2 of 3 · Expires in 5 minutes</p>
                </div>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">2 / 3</span>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Enter the 6-digit OTP sent to <span className="font-semibold text-slate-700 dark:text-slate-200">{form.email}</span>
              </p>
              {devOtp && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <span className="inline-flex items-center gap-1.5 font-medium"><Sparkles className="size-3.5" /> Dev OTP: <strong className="tracking-widest">{devOtp}</strong></span>
                  <button type="button" onClick={() => setOtp(devOtp)} className="cursor-pointer font-bold underline">Auto-fill</button>
                </div>
              )}
              <OtpBoxes value={otp} onChange={setOtp} disabled={busy} />
              <button className="btn-primary w-full" disabled={busy || otp.length !== 6}>
                {busy ? 'Verifying…' : 'Verify OTP'}
              </button>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <button type="button" onClick={() => setRegStep('details')} className="cursor-pointer font-semibold hover:text-slate-800 dark:hover:text-white">Change email</button>
                <button type="button" disabled={cooldown > 0 || busy} onClick={() => requestOtp('register')} className="cursor-pointer font-semibold text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-emerald-400">
                  {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {/* CREATE ACCOUNT - STEP 3 (ACCOUNT SECURITY) */}
          {mode === 'register' && regStep === 'security' && (
            <form onSubmit={handleRegisterCreate} className="animate-fade-up space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight text-[#0b2a4a] dark:text-white">Account Security</h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Step 3 of 3 · Create your password</p>
                </div>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">3 / 3</span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs dark:border-emerald-800/60 dark:bg-emerald-950/40">
                <span className="truncate font-medium text-slate-700 dark:text-slate-200">{form.email}</span>
                <span className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 font-semibold text-white">
                  <CheckCircle2 className="size-3" /> Verified
                </span>
              </div>

              <div>
                <PasswordInput
                  label="Password *"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  minLength={8}
                />
                {form.password && (
                  <div className="mt-2 space-y-1">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[0, 1, 2, 3].map((i) => (
                        <div key={i} className={`h-1.5 rounded-full transition-colors ${i < score ? strengthColors[score] : 'bg-slate-200 dark:bg-slate-800'}`} />
                      ))}
                    </div>
                    <p className="text-[11px] font-medium text-slate-500">Strength: {strengthLabels[score]}</p>
                  </div>
                )}
              </div>

              <PasswordInput
                label="Confirm Password *"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter password"
                autoComplete="new-password"
                minLength={8}
              />

              <label className="label">
                Security PIN <span className="text-xs font-normal text-slate-400">(Optional 4 or 6 digits)</span>
                <div className="relative mt-1.5">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                  <input
                    className="input mt-0 pl-10 tracking-widest"
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="4 or 6-digit PIN"
                    value={form.securityPin}
                    onChange={(e) => setForm({ ...form, securityPin: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                  />
                </div>
              </label>

              <button className="btn-primary w-full" disabled={busy}>
                {busy ? 'Creating account…' : 'Create Account'}
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD - STEP 1 (EMAIL) */}
          {mode === 'forgot' && forgotStep === 'email' && (
            <form onSubmit={handleForgotEmail} className="animate-fade-up space-y-4">
              <div className="flex size-11 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                <KeyRound className="size-5" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-[#0b2a4a] dark:text-white">Reset your password</h2>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Enter your registered email and we&apos;ll send a 6-digit verification OTP.</p>
              </div>
              <label className="label">
                Email address
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                  <input className="input mt-0 pl-10" type="email" required autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
              </label>
              <button className="btn-primary w-full" disabled={busy}>
                {busy ? 'Sending OTP…' : 'Send Reset OTP'}
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD - STEP 2 (OTP) */}
          {mode === 'forgot' && forgotStep === 'otp' && (
            <form onSubmit={handleForgotVerifyOtp} className="animate-fade-up space-y-4">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-[#0b2a4a] dark:text-white">Enter verification OTP</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Check <span className="font-semibold text-slate-700 dark:text-slate-200">{form.email}</span> for your 6-digit code.
                </p>
              </div>
              {devOtp && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <span className="inline-flex items-center gap-1.5 font-medium"><Sparkles className="size-3.5" /> Dev OTP: <strong className="tracking-widest">{devOtp}</strong></span>
                  <button type="button" onClick={() => setOtp(devOtp)} className="cursor-pointer font-bold underline">Auto-fill</button>
                </div>
              )}
              <OtpBoxes value={otp} onChange={setOtp} disabled={busy} />
              <button className="btn-primary w-full" disabled={busy || otp.length !== 6}>
                {busy ? 'Verifying…' : 'Verify OTP'}
              </button>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <button type="button" onClick={() => setForgotStep('email')} className="cursor-pointer font-semibold hover:text-slate-800 dark:hover:text-white">Change email</button>
                <button type="button" disabled={cooldown > 0 || busy} onClick={() => requestOtp('reset')} className="cursor-pointer font-semibold text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-emerald-400">
                  {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          {/* FORGOT PASSWORD - STEP 3 (NEW PASSWORD) */}
          {mode === 'forgot' && forgotStep === 'reset' && (
            <form onSubmit={handleResetPassword} className="animate-fade-up space-y-4">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-[#0b2a4a] dark:text-white">Set a new password</h2>
                <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Choose a strong password for {form.email}.</p>
              </div>
              <PasswordInput
                label="New password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                minLength={8}
              />
              <PasswordInput
                label="Confirm new password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter password"
                autoComplete="new-password"
                minLength={8}
              />
              <button className="btn-primary w-full" disabled={busy}>
                {busy ? 'Updating password…' : 'Reset Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
