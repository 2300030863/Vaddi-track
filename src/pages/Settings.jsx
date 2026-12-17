import { useEffect, useState } from 'react';
import { CheckCircle2, Download, KeyRound, Lock, Moon, Sparkles, Sun, Upload } from 'lucide-react';
import { todayIST } from '@vadditrack/shared';
import { api, store } from '../lib.js';
import { Page, Confirm, useToast } from '../ui.jsx';

export default function Settings({ user, onUser, onSignIn, onLock, dark, toggleTheme }) {
  const toast = useToast();
  const [backup, setBackup] = useState(null);
  const [profile, setProfile] = useState({
    name: user.name || '',
    mobile: user.mobile || '',
    dob: user.dob || '',
    village: user.village || '',
    mandal: user.mandal || '',
    district: user.district || '',
    state: user.state || '',
    pinCode: user.pinCode || '',
  });
  const [pinForm, setPinForm] = useState({ currentPassword: '', pin: '' });
  const [pinBusy, setPinBusy] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwStep, setPwStep] = useState('form'); // 'form' | 'otp' | 'verified'
  const [pwOtp, setPwOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [pwBusy, setPwBusy] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendPwOtp(e) {
    e?.preventDefault();
    setPwBusy(true);
    try {
      const res = await api('/auth/send-otp', { method: 'POST', body: { email: user.email, purpose: 'change_password' } });
      setDevOtp(res.devOtp || '');
      setCooldown(60);
      setPwOtp('');
      setPwStep('otp');
      toast(res.message || 'OTP sent to your email');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setPwBusy(false);
    }
  }

  async function verifyPwOtp(e) {
    e.preventDefault();
    if (pwOtp.length !== 6) return toast('Enter the 6-digit OTP', 'error');
    setPwBusy(true);
    try {
      await api('/auth/verify-otp', { method: 'POST', body: { email: user.email, otp: pwOtp, purpose: 'change_password' } });
      setPwStep('verified');
      toast('Email verified! Click Change password to confirm.');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setPwBusy(false);
    }
  }

  async function submitPwChange(e) {
    e.preventDefault();
    setPwBusy(true);
    try {
      onSignIn(await api('/auth/password', { method: 'PUT', body: { ...pw, otp: pwOtp } }));
      setPw({ currentPassword: '', newPassword: '' });
      setPwOtp('');
      setDevOtp('');
      setPwStep('form');
      toast('Password changed; other devices signed out');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setPwBusy(false);
    }
  }
  const [prefs, setPrefs] = useState({ rateType: store.get('vt-rateType') || 'rupee', calc: store.get('vt-calc') || 'simple' });
  const run = (fn, message) => async (e) => {
    e?.preventDefault();
    try { await fn(); toast(message); } catch (err) { toast(err.message, 'error'); }
  };
  const pref = (key, value) => { store.set(`vt-${key}`, value); setPrefs({ ...prefs, [key]: value }); };

  return (
    <Page title="Settings">
      <div className="grid gap-4 lg:grid-cols-2">
        <form className="card space-y-3" onSubmit={run(async () => onUser((await api('/auth/me', { method: 'PUT', body: { ...profile, dob: profile.dob || null } })).user), 'Profile saved')}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Profile</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
              <CheckCircle2 className="size-3.5" /> Verified
            </span>
          </div>
          <p className="text-sm text-slate-500">{user.email}</p>
          <label className="label">Full Name<input className="input" required maxLength={80} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="label">Mobile<input className="input" type="tel" placeholder="9876543210" value={profile.mobile} onChange={(e) => setProfile({ ...profile, mobile: e.target.value })} /></label>
            <label className="label">Date of Birth<input className="input" type="date" value={profile.dob} onChange={(e) => setProfile({ ...profile, dob: e.target.value })} /></label>
            <label className="label">Village / Town<input className="input" maxLength={120} value={profile.village} onChange={(e) => setProfile({ ...profile, village: e.target.value })} /></label>
            <label className="label">Mandal<input className="input" maxLength={120} value={profile.mandal} onChange={(e) => setProfile({ ...profile, mandal: e.target.value })} /></label>
            <label className="label">District<input className="input" maxLength={120} value={profile.district} onChange={(e) => setProfile({ ...profile, district: e.target.value })} /></label>
            <label className="label">State<input className="input" maxLength={120} value={profile.state} onChange={(e) => setProfile({ ...profile, state: e.target.value })} /></label>
          </div>
          <label className="label">PIN Code<input className="input" type="text" inputMode="numeric" maxLength={6} placeholder="6-digit PIN Code" value={profile.pinCode} onChange={(e) => setProfile({ ...profile, pinCode: e.target.value.replace(/\D/g, '').slice(0, 6) })} /></label>
          <button className="btn-primary">Save profile</button>
        </form>
        <form className="card space-y-3" onSubmit={pwStep === 'form' ? sendPwOtp : pwStep === 'otp' ? verifyPwOtp : submitPwChange}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Change password</h2>
            {pwStep === 'verified' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                <CheckCircle2 className="size-3.5" /> Email verified
              </span>
            )}
          </div>
          <label className="label">Current password<input className="input" type="password" autoComplete="current-password" required disabled={pwStep !== 'form'} value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></label>
          <label className="label">New password<input className="input" type="password" autoComplete="new-password" required minLength={8} maxLength={72} disabled={pwStep !== 'form'} value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></label>
          {pwStep === 'otp' && (
            <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-700/70 dark:bg-slate-950/50">
              <p className="text-xs text-slate-500">Enter the 6-digit OTP sent to <strong className="text-slate-700 dark:text-slate-200">{user.email}</strong></p>
              {devOtp && (
                <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <span className="inline-flex items-center gap-1"><Sparkles className="size-3.5" /> Dev OTP: <strong className="tracking-widest">{devOtp}</strong></span>
                  <button type="button" onClick={() => setPwOtp(devOtp)} className="cursor-pointer font-bold underline">Auto-fill</button>
                </div>
              )}
              <input className="input mt-0 text-center text-base font-bold tracking-[0.35em]" type="text" inputMode="numeric" maxLength={6} required placeholder="••••••" value={pwOtp} onChange={(e) => setPwOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} />
              <div className="flex items-center justify-between text-xs">
                <button type="button" onClick={() => setPwStep('form')} className="cursor-pointer font-medium text-slate-500 hover:text-slate-800 dark:hover:text-white">Edit passwords</button>
                <button type="button" disabled={cooldown > 0 || pwBusy} onClick={() => sendPwOtp()} className="cursor-pointer font-semibold text-emerald-700 disabled:opacity-50 dark:text-emerald-400">
                  {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" disabled={pwBusy}>
              {pwBusy ? 'Please wait…' : pwStep === 'form' ? 'Send OTP to change password' : pwStep === 'otp' ? 'Verify OTP' : 'Change password'}
            </button>
            {pwStep === 'verified' && (
              <button type="button" className="btn-ghost" onClick={() => { setPwStep('form'); setPwOtp(''); }}>Cancel</button>
            )}
          </div>
        </form>
        <form className="card space-y-3" onSubmit={async (e) => {
          e.preventDefault();
          if (pinForm.pin && !/^(\d{4}|\d{6})$/.test(pinForm.pin)) return toast('Security PIN must be 4 or 6 digits', 'error');
          setPinBusy(true);
          try {
            const res = await api('/auth/pin', { method: 'PUT', body: pinForm });
            onUser(res.user);
            setPinForm({ currentPassword: '', pin: '' });
            toast(res.user.hasSecurityPin ? 'Security PIN updated' : 'Security PIN removed');
          } catch (err) { toast(err.message, 'error'); } finally { setPinBusy(false); }
        }}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Security PIN Lock</h2>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${user.hasSecurityPin ? 'bg-emerald-600/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
              {user.hasSecurityPin ? 'Enabled' : 'Not set'}
            </span>
          </div>
          <p className="text-xs text-slate-500">Set an optional 4 or 6-digit PIN to quickly lock &amp; unlock VaddiTrack on this device.</p>
          <label className="label">Current password<input className="input" type="password" autoComplete="current-password" required value={pinForm.currentPassword} onChange={(e) => setPinForm({ ...pinForm, currentPassword: e.target.value })} /></label>
          <label className="label">New Security PIN <span className="text-xs font-normal text-slate-400">(4 or 6 digits; leave blank to remove)</span>
            <div className="relative mt-1.5">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
              <input className="input mt-0 pl-10 tracking-widest" type="password" inputMode="numeric" maxLength={6} placeholder="••••" value={pinForm.pin} onChange={(e) => setPinForm({ ...pinForm, pin: e.target.value.replace(/\D/g, '').slice(0, 6) })} />
            </div>
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" disabled={pinBusy}>{pinBusy ? 'Saving…' : user.hasSecurityPin ? 'Update / Remove PIN' : 'Enable Security PIN'}</button>
            {user.hasSecurityPin && (
              <button type="button" className="btn-ghost" onClick={onLock}><Lock className="size-4" />Lock app now</button>
            )}
          </div>
        </form>
        <section className="card space-y-3 lg:col-span-2">
          <h2 className="font-semibold">Preferences on this device</h2>
          <label className="label">Default rate format<select className="input" value={prefs.rateType} onChange={(e) => pref('rateType', e.target.value)}><option value="rupee">₹ per ₹100 per month</option><option value="percentage">Percentage</option></select></label>
          <label className="label">Default calculation<select className="input" value={prefs.calc} onChange={(e) => pref('calc', e.target.value)}><option value="simple">Simple</option><option value="compound">Compound</option></select></label>
          <button className="btn-ghost" onClick={toggleTheme}>{dark ? <Sun className="size-4" /> : <Moon className="size-4" />}{dark ? 'Light mode' : 'Dark mode'}</button>
        </section>
        <form className="card space-y-3" onSubmit={async (e) => {
          e.preventDefault();
          if (pinForm.pin && !/^(\d{4}|\d{6})$/.test(pinForm.pin)) return toast('Security PIN must be 4 or 6 digits', 'error');
          setPinBusy(true);
          try {
            const res = await api('/auth/pin', { method: 'PUT', body: pinForm });
            onUser(res.user);
            setPinForm({ currentPassword: '', pin: '' });
            toast(res.user.hasSecurityPin ? 'Security PIN updated' : 'Security PIN removed');
          } catch (err) { toast(err.message, 'error'); } finally { setPinBusy(false); }
        }}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Security PIN Lock</h2>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${user.hasSecurityPin ? 'bg-emerald-600/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
              {user.hasSecurityPin ? 'Enabled' : 'Not set'}
            </span>
          </div>
          <p className="text-xs text-slate-500">Set an optional 4 or 6-digit PIN to quickly lock &amp; unlock VaddiTrack on this device.</p>
          <label className="label">Current password<input className="input" type="password" autoComplete="current-password" required value={pinForm.currentPassword} onChange={(e) => setPinForm({ ...pinForm, currentPassword: e.target.value })} /></label>
          <label className="label">New Security PIN <span className="text-xs font-normal text-slate-400">(4 or 6 digits; leave blank to remove)</span>
            <div className="relative mt-1.5">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
              <input className="input mt-0 pl-10 tracking-widest" type="password" inputMode="numeric" maxLength={6} placeholder="••••" value={pinForm.pin} onChange={(e) => setPinForm({ ...pinForm, pin: e.target.value.replace(/\D/g, '').slice(0, 6) })} />
            </div>
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" disabled={pinBusy}>{pinBusy ? 'Saving…' : user.hasSecurityPin ? 'Update / Remove PIN' : 'Enable Security PIN'}</button>
            {user.hasSecurityPin && (
              <button type="button" className="btn-ghost" onClick={onLock}><Lock className="size-4" />Lock app now</button>
            )}
          </div>
        </form>
        <section className="card space-y-3 lg:col-span-2">
          <h2 className="font-semibold">Your data</h2>
          <p className="text-sm text-slate-500">Download all people, transactions and payments as a JSON backup.</p>
          <button className="btn-ghost" onClick={run(async () => {
            const url = URL.createObjectURL(new Blob([JSON.stringify(await api('/export'), null, 2)], { type: 'application/json' }));
            Object.assign(document.createElement('a'), { href: url, download: `vadditrack-backup-${todayIST()}.json` }).click();
            setTimeout(() => URL.revokeObjectURL(url), 10_000);
          }, 'Backup downloaded')}><Download className="size-4" />Download backup</button>
          <label className="btn-ghost w-full"><Upload className="size-4" />Restore from backup
            <input type="file" accept="application/json,.json" className="sr-only" onChange={async (e) => {
              const file = e.target.files[0];
              e.target.value = '';
              if (!file) return;
              try {
                const data = JSON.parse(await file.text());
                if (![data.people, data.transactions, data.payments].every(Array.isArray)) throw new Error();
                setBackup(data);
              } catch { toast('This is not a VaddiTrack backup file', 'error'); }
            }} />
          </label>
          <p className="text-xs text-slate-500">Restore works only in an empty account.</p>
        </section>
      </div>
      {backup && <Confirm title="Restore backup?" confirmLabel="Restore" onClose={() => setBackup(null)}
        message={`${backup.people.length} people, ${backup.transactions.length} transactions and ${backup.payments.length} payments will be added to this account.`}
        onConfirm={async () => { await api('/restore', { method: 'POST', body: backup }); toast('Backup restored'); }} />}
    </Page>
  );
}
