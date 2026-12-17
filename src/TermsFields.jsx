import { RUPEE_PRESETS, PERCENT_PRESETS, annualRate, formatINR, todayIST } from '@vadditrack/shared';
import { store } from './lib.js';

export const defaultTerms = () => ({
  principal: '', date: todayIST(), dueDate: '', rateType: store.get('vt-rateType') || 'rupee', ratePeriod: 'monthly', rate: '2',
  calculationType: store.get('vt-calc') || 'simple', compounding: 'daily',
});
export const toTerms = (f) => ({
  principal: Number(f.principal), date: f.date, dueDate: f.dueDate || null, rateType: f.rateType,
  ratePeriod: f.rateType === 'rupee' ? 'monthly' : f.ratePeriod, rate: Number(f.rate),
  calculationType: f.calculationType, compounding: f.compounding,
});

export function Choice({ label, value, options, onChange, disabled }) {
  return (
    <fieldset disabled={disabled}>
      <legend className="label">{label}</legend>
      <div className="mt-1 grid grid-flow-col auto-cols-fr gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        {options.map(([v, text]) => (
          <button type="button" key={v} aria-pressed={value === v} onClick={() => onChange(v)}
            className={`min-h-10 cursor-pointer rounded-lg px-2 text-sm font-semibold disabled:cursor-not-allowed ${value === v ? 'bg-white text-emerald-700 shadow dark:bg-slate-950 dark:text-emerald-400' : 'text-slate-500'}`}>
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function RateFields({ form, set, disabled }) {
  const rupee = form.rateType === 'rupee';
  const presets = rupee ? RUPEE_PRESETS : PERCENT_PRESETS;
  const rate = Number(form.rate);
  const valid = form.rate !== '' && rate >= 0;
  const annual = valid ? annualRate({ ...form, rate }).toNumber() : 0;
  const principal = Number(form.principal);
  return (
    <div className="space-y-3">
      <Choice label="Interest rate format" value={form.rateType} disabled={disabled} onChange={(v) => set({ rateType: v, ratePeriod: 'monthly', rate: '2' })}
        options={[['rupee', '₹ per ₹100 (Vaddi)'], ['percentage', 'Percentage %']]} />
      {!rupee && <Choice label="Rate period" value={form.ratePeriod} disabled={disabled} onChange={(v) => set({ ratePeriod: v })} options={[['monthly', '% per month'], ['annual', '% per year']]} />}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Preset rates">
        {presets.map((p) => (
          <button type="button" key={p} disabled={disabled} className={rate === p && valid ? 'chip-on' : 'chip'} onClick={() => set({ rate: String(p) })}>
            {rupee ? `₹${p.toFixed(p % 1 ? 2 : 0)}` : `${p}%`}
          </button>
        ))}
      </div>
      <label className="label">Custom rate ({rupee ? '₹ per ₹100 per month' : `% per ${form.ratePeriod === 'monthly' ? 'month' : 'year'}`})
        <input className="input" type="number" inputMode="decimal" step="any" min="0" max="1000" required disabled={disabled} value={form.rate} onChange={(e) => set({ rate: e.target.value })} />
      </label>
      {valid && (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200" aria-live="polite">
          <strong>{rupee ? `₹${rate} interest per ₹100 per month` : `${rate}% per ${form.ratePeriod === 'monthly' ? 'month' : 'year'}`}</strong>
          {' · '}{annual}% a year (nominal simple)
          {principal > 0 && <> · {formatINR((principal * annual) / 1200)} for a 1/12 year</>}
        </p>
      )}
    </div>
  );
}

export function MethodFields({ form, set, disabled }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Choice label="Interest calculation" value={form.calculationType} disabled={disabled} onChange={(v) => set({ calculationType: v })} options={[['simple', 'Simple'], ['compound', 'Compound']]} />
      {form.calculationType === 'compound' && <Choice label="Compounding frequency" value={form.compounding} disabled={disabled} onChange={(v) => set({ compounding: v })} options={[['daily', 'Daily'], ['monthly', 'Monthly']]} />}
    </div>
  );
}
