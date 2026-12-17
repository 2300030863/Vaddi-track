import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Pencil, PlusCircle, Trash2, Wallet, FileText, Phone } from 'lucide-react';
import { formatINR } from '@vadditrack/shared';
import { api, useApi } from '../lib.js';
import { Page, Loaded, Empty, DataTable, Modal, Confirm, useToast } from '../ui.jsx';
import { txnColumns as c } from '../columns.jsx';
import PaymentForm from '../PaymentForm.jsx';

function PersonForm({ person, onClose, onSaved }) {
  const [form, setForm] = useState({ name: person?.name ?? '', mobile: person?.mobile ?? '', address: person?.address ?? '', notes: person?.notes ?? '' });
  const toast = useToast();
  async function submit(e) {
    e.preventDefault();
    try {
      await api(person ? `/people/${person._id}` : '/people', { method: person ? 'PUT' : 'POST', body: form });
      toast('Person saved'); onSaved(); onClose();
    } catch (err) { toast(err.message, 'error'); }
  }
  return (
    <Modal title={person ? 'Edit person' : 'Add person'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {[['name', 'Full name'], ['mobile', 'Mobile number'], ['address', 'Address'], ['notes', 'Notes']].map(([k, label]) => (
          <label key={k} className="label">{label}<input className="input" required={k === 'name'} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></label>
        ))}
        <button className="btn-primary w-full">Save</button>
      </form>
    </Modal>
  );
}

export function People() {
  const state = useApi('/people');
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();
  const money = (key, label) => ({ key, label, num: true, render: (r) => formatINR(r[key]) });
  return (
    <Page title="People" subtitle="Person-wise accounts" actions={<button className="btn-primary" onClick={() => setAdding(true)}><PlusCircle className="size-4" />Add person</button>}>
      <Loaded state={state}>{(people) => (
        <section className="card space-y-3">
          <label className="label">Search people<input className="input" type="search" placeholder="Name or mobile" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
          <DataTable
            columns={[{ key: 'name', label: 'Name', render: (r) => <span className="font-semibold">{r.name}</span> }, { key: 'mobile', label: 'Phone' }, money('totalGiven', 'Given'), money('totalTaken', 'Taken'), money('totalReceivable', 'To receive'), money('totalPayable', 'To pay'), { key: 'activeTransactions', label: 'Active', num: true }]}
            rows={people.filter((p) => `${p.name} ${p.mobile}`.toLowerCase().includes(search.toLowerCase()))}
            onRow={(p) => navigate(`/people/${p._id}`)}
            empty={<Empty title={search ? 'No one matches your search' : 'No people yet'} />}
          />
        </section>
      )}</Loaded>
      {adding && <PersonForm onClose={() => setAdding(false)} onSaved={state.reload} />}
    </Page>
  );
}

export function Person() {
  const { id } = useParams();
  const state = useApi(`/people/${id}`);
  const [dialog, setDialog] = useState(null);
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();
  const toast = useToast();
  return (
    <Loaded state={state}>{(p) => (
      <Page title={p.name} subtitle={[p.mobile, p.address].filter(Boolean).join(' · ') || 'Person account'} actions={<>
        {p.mobile && <a className="btn-ghost" href={`tel:${p.mobile}`}><Phone className="size-4" />Call</a>}
        <Link className="btn-primary" to="/add" state={{ personId: p._id }}><PlusCircle className="size-4" />Transaction</Link>
        <button className="btn-ghost" onClick={() => setDialog('pay')}><Wallet className="size-4" />Payment</button>
        <Link className="btn-ghost" to={`/reports?type=statement&personId=${p._id}`}><FileText className="size-4" />Statement</Link>
        <button className="btn-ghost" onClick={() => setDialog('edit')}><Pencil className="size-4" />Edit</button>
        <button className="btn-ghost text-rose-600" onClick={() => setDialog('delete')}><Trash2 className="size-4" />Delete</button>
      </>}>
        {p.notes && <p className="card text-sm">{p.notes}</p>}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[['Total given', p.totalGiven], ['Total taken', p.totalTaken], ['Principal to receive', p.principalReceivable], ['Principal to pay', p.principalPayable], ['Interest to receive', p.interestReceivable], ['Interest to pay', p.interestPayable], ['Total payments', p.totalPayments]].map(([k, v]) => (
            <div key={k} className="card p-3"><div className="text-xs text-slate-500">{k}</div><div className="font-bold break-words tabular-nums">{formatINR(v)}</div></div>
          ))}
          <div className="card p-3"><div className="text-xs text-slate-500">Active / completed</div><div className="font-bold">{p.activeTransactions} / {p.completedTransactions}</div></div>
        </div>
        <section className="card space-y-3">
          <label className="label">Show
            <select className="input sm:max-w-xs" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All transactions</option><option value="active">Active</option><option value="done">Completed</option>
            </select>
          </label>
          <DataTable columns={[c.code, c.type, c.principal, c.rate, c.date, c.interest, c.total, c.status]}
            rows={p.transactions.filter((t) => filter === 'all' || (filter === 'done') === (t.status === 'Fully Paid'))} onRow={(t) => navigate(`/transactions/${t._id}`)} />
        </section>
        {dialog === 'pay' && <PaymentForm onClose={() => setDialog(null)} onSaved={state.reload}
          transactions={p.transactions.map((t) => ({ ...t, payments: p.payments.filter((x) => x.transactionId === t._id) }))} />}
        {dialog === 'edit' && <PersonForm person={p} onClose={() => setDialog(null)} onSaved={state.reload} />}
        {dialog === 'delete' && <Confirm title="Delete person?" message={`${p.name} will be removed. A person with transactions cannot be deleted.`} onClose={() => setDialog(null)}
          onConfirm={async () => { await api(`/people/${p._id}`, { method: 'DELETE' }); toast('Person deleted'); navigate('/people'); }} />}
      </Page>
    )}</Loaded>
  );
}
