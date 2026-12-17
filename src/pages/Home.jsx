import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, FileSpreadsheet, Lock, ShieldCheck, Sparkles, TrendingUp, Users, Wallet } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-dvh">
      {/* Floating Glassmorphic Top Bar */}
      <header className="sticky top-3 z-20 mx-auto max-w-6xl px-4">
        <div className="flex items-center justify-between gap-3 rounded-full border border-white/70 bg-white/65 px-4 py-2 shadow-[0_8px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/75">
          <Link to="/" className="flex items-center gap-2.5 font-extrabold tracking-tight text-[#0b2a4a] dark:text-white">
            <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 text-sm font-extrabold text-white shadow-sm">₹</span>
            <span className="text-base">VaddiTrack</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/login" className="rounded-full px-4 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10">
              Sign in
            </Link>
            <Link to="/register" className="btn-primary min-h-9 rounded-full px-4 py-1.5 text-xs sm:text-sm">
              Create account
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="mx-auto max-w-6xl px-4 pt-12 pb-20 sm:px-6 sm:pt-16">
        <section className="grid items-center gap-10 lg:grid-cols-12">
          <div className="animate-fade-up space-y-6 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-1 text-xs font-bold text-emerald-700 backdrop-blur-sm dark:text-emerald-300">
              <Sparkles className="size-3.5" /> Built for Indian Vaddi &amp; Percentage Lending
            </span>
            <h1 className="text-4xl leading-[1.1] font-extrabold tracking-tight text-[#0b2a4a] sm:text-5xl dark:text-white">
              Track every rupee.<br />
              <span className="text-emerald-600 dark:text-emerald-400">Master your vaddi.</span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Record money given and taken, calculate exact daily or monthly interest to the paisa, log repayments with automatic interest-first allocation, and export clean PDF &amp; Excel statements.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/register" className="btn-primary px-6 py-3 text-sm sm:text-base">
                Create free account <ArrowRight className="size-4" />
              </Link>
              <Link to="/login" className="btn-ghost px-6 py-3 text-sm sm:text-base">
                Sign in to ledger
              </Link>
            </div>
          </div>

          {/* Live Ledger Preview Card */}
          <div className="card animate-fade-up space-y-4 p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Sample Vaddi Calculation</p>
                <h2 className="mt-0.5 text-lg font-extrabold text-[#0b2a4a] dark:text-white">₹2 per ₹100 / month</h2>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">Active</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/70 bg-white/50 p-3.5 dark:border-white/10 dark:bg-white/5">
                <p className="text-xs text-slate-500">Principal</p>
                <p className="mt-1 text-xl font-extrabold text-[#0b2a4a] tabular-nums dark:text-white">₹1,00,000</p>
              </div>
              <div className="rounded-xl border border-white/70 bg-white/50 p-3.5 dark:border-white/10 dark:bg-white/5">
                <p className="text-xs text-slate-500">365-Day Interest</p>
                <p className="mt-1 text-xl font-extrabold text-emerald-600 tabular-nums dark:text-emerald-400">+₹24,000</p>
              </div>
            </div>
            <div className="space-y-2 rounded-xl border border-white/70 bg-white/50 p-3.5 text-xs text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
              <div className="flex justify-between"><span>Interest-first allocation</span><strong className="text-emerald-700 dark:text-emerald-400">Automatic</strong></div>
              <div className="flex justify-between"><span>Compounding</span><strong>Simple · Monthly · Daily</strong></div>
              <div className="flex justify-between"><span>Account protection</span><strong>Email OTP · Security PIN</strong></div>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            [TrendingUp, 'Exact Vaddi & % Math', 'Switch between ₹ per ₹100/month and annual % with 365-day precision.'],
            [Wallet, 'Interest-First Repayments', 'Partial payments clear accrued interest first and update principal automatically.'],
            [Users, 'People-Wise Accounts', 'See total given, taken, receivable, and payable per person at a glance.'],
            [Calculator, 'Built-in Calculator', 'Preview interest formulas and day counts before adding a transaction.'],
            [FileSpreadsheet, 'PDF & Excel Statements', 'Download printable receipts, transaction ledgers, and full backups anytime.'],
            [ShieldCheck, 'OTP & Security PIN Lock', 'Brevo email OTP verification, password recovery, and optional quick PIN lock.'],
          ].map(([Icon, title, desc]) => (
            <div key={title} className="card space-y-2.5 p-5 transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                <Icon className="size-5" />
              </div>
              <h3 className="font-bold text-[#0b2a4a] dark:text-white">{title}</h3>
              <p className="text-sm leading-relaxed text-slate-500">{desc}</p>
            </div>
          ))}
        </section>

        {/* Bottom CTA */}
        <section className="card mt-12 flex flex-col items-center justify-between gap-4 p-6 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Lock className="size-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#0b2a4a] dark:text-white">Ready to manage your vaddi ledger?</h3>
              <p className="text-sm text-slate-500">Sign in or create an OTP-verified account in under a minute.</p>
            </div>
          </div>
          <div className="flex gap-2.5">
            <Link to="/login" className="btn-ghost">Sign in</Link>
            <Link to="/register" className="btn-primary">Get started</Link>
          </div>
        </section>
      </main>
    </div>
  );
}
