import { formatINR, describeRate, describeMethod } from '@vadditrack/shared';
import { niceDate } from './lib.js';
import { Badge, Kind } from './ui.jsx';

const money = (key, label) => ({ key, label, num: true, render: (r) => formatINR(r[key]) });
export const txnColumns = {
  code: { key: 'code', label: 'ID' },
  person: { key: 'personName', label: 'Person', render: (r) => <span className="font-semibold">{r.personName}</span> },
  type: { key: 'type', label: 'Type', render: (r) => <Kind type={r.type} /> },
  principal: money('principal', 'Principal'),
  method: { key: 'calculationType', label: 'Interest type', render: (r) => describeMethod(r) },
  rate: { key: 'rate', label: 'Rate', render: (r) => describeRate(r) },
  date: { key: 'date', label: 'Date', render: (r) => <span className="whitespace-nowrap">{niceDate(r.date)}</span> },
  days: { key: 'days', label: 'Days', num: true },
  interest: money('interestAccrued', 'Interest'),
  total: money('totalOutstanding', 'Outstanding'),
  lastPayment: { key: 'lastPaymentDate', label: 'Last payment', render: (r) => niceDate(r.lastPaymentDate) },
  status: { key: 'status', label: 'Status', render: (r) => <Badge status={r.status} /> },
};
