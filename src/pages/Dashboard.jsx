import { Link, useNavigate } from 'react-router-dom';
import { PlusCircle, ArrowUpRight, ArrowDownLeft, Landmark, TrendingUp, TrendingDown, Activity, Users } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { formatINR } from '@vadditrack/shared';
import { useApi, niceDate } from '../lib.js';
import { Page, Loaded, Empty, DataTable } from '../ui.jsx';
import { txnColumns as c } from '../columns.jsx';

const monthLabel = (m) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' });
const short = (v) => (v >= 1e7 ? `${+(v / 1e7).toFixed(1)}Cr` : v >= 1e5 ? `${+(v / 1e5).toFixed(1)}L` : v >= 1e3 ? `${+(v / 1e3).toFixed(1)}K` : v);
const axis = { stroke: 'var(--c-axis)', fontSize: 11, tickLine: false };

function Chart({ title, data, Type, series }) {
  const Series = Type === BarChart ? Bar : Line;
  return (
    <section className="card min-w-0">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-bold tracking-tight text-[#0b2a4a] dark:text-white">{title}</h2>
      </div>
      <ResponsiveContainer width="100%" height={225}>
        <Type data={data} margin={{ left: -12, right: 6 }}>
          <CartesianGrid stroke="var(--c-grid)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="month" tickFormatter={monthLabel} {...axis} />
          <YAxis tickFormatter={short} {...axis} />
          <Tooltip formatter={(v) => formatINR(v)} labelFormatter={monthLabel} contentStyle={{ background: 'var(--c-tip)', border: '1px solid var(--c-grid)', borderRadius: 12, boxShadow: '0 10px 25px -5px rgba(0,0,0,0.12)' }} />
          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
          {series.map(([key, name, color]) => <Series key={key} dataKey={key} name={name} fill={color} stroke={color} strokeWidth={2.5} radius={[6, 6, 0, 0]} dot={false} />)}
        </Type>
      </ResponsiveContainer>
    </section>
  );
}

export default function Dashboard() {
  const state = useApi('/dashboard');
  const navigate = useNavigate();
  const add = <Link to="/add" className="btn-primary"><PlusCircle className="size-5" />Add transaction</Link>;
  return (
    <Page title="Dashboard" subtitle="Your lending, borrowing & vaddi overview" actions={add}>
      <Loaded state={state}>{(d) => (
        <>
          <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-4">
            {[
              ['Total Money Given', formatINR(d.totalGiven), ArrowUpRight, null, 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'],
              ['Total Money Taken', formatINR(d.totalTaken), ArrowDownLeft, null, 'bg-sky-500/10 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400'],
              ['Principal Outstanding', formatINR(d.totalPrincipalOutstanding), Landmark, `Receive ${formatINR(d.principalReceivable)} · Pay ${formatINR(d.principalPayable)}`, 'bg-amber-500/10 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'],
              ['Interest Earned', formatINR(d.interestEarned), TrendingUp, `Not yet received ${formatINR(d.interestReceivable)}`, 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'],
              ['Interest Payable', formatINR(d.interestPayable), TrendingDown, 'Unpaid, on money taken', 'bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400'],
              ['Active Transactions', d.activeTransactions, Activity, null, 'bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'],
              ['Total People', d.totalPeople, Users, null, 'bg-slate-500/10 text-slate-600 dark:bg-slate-400/15 dark:text-slate-300'],
            ].map(([label, value, Icon, hint, badgeTone]) => (
              <div key={label} className="card group min-w-0 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-start justify-between gap-2 text-xs font-semibold text-slate-500 sm:text-[13px] dark:text-slate-400">
                  <span>{label}</span>
                  <span className={`flex size-8 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${badgeTone}`}>
                    <Icon className="size-4" />
                  </span>
                </div>
                <div className="mt-2 text-lg font-extrabold tracking-tight break-words text-[#0b2a4a] tabular-nums sm:text-2xl dark:text-white">{value}</div>
                {hint && <div className="mt-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">{hint}</div>}
              </div>
            ))}
          </div>
          {!d.recent.length ? <div className="card"><Empty title="No transactions yet" hint="Add money you gave or took and your dashboard fills in." action={add} /></div> : (
            <>
              <div className="grid gap-4 xl:grid-cols-3">
                <Chart title="Money given vs taken" data={d.monthly} Type={BarChart} series={[['given', 'Given', 'var(--c-green)'], ['taken', 'Taken', 'var(--c-navy)']]} />
                <Chart title="Monthly interest earned" data={d.monthly} Type={BarChart} series={[['interestEarned', 'Interest earned', 'var(--c-green)']]} />
                <Chart title="Outstanding balance" data={d.monthly} Type={LineChart} series={[['receivable', 'To receive', 'var(--c-green)'], ['payable', 'To pay', 'var(--c-navy)']]} />
              </div>
              <section className="card">
                <h2 className="mb-3 font-semibold">Recent transactions <span className="text-xs font-normal text-slate-500">as on {niceDate(d.asOf)}</span></h2>
                <DataTable columns={[c.person, c.type, c.principal, c.rate, c.date, c.interest, c.total, c.status]} rows={d.recent} onRow={(r) => navigate(`/transactions/${r._id}`)} />
              </section>
            </>
          )}
        </>
      )}</Loaded>
    </Page>
  );
}
