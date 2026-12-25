import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { makePayment, type JobPayment } from '@ongarage/shared';
import { useNotice } from './NoticeContext';

// Every SOS job carried right through (to the owner's rating), or cancelled after a responder was on it, is kept here and listed in Activity as its own record.

export type SOSRecord = {
  id: string;
  completedAt: number;
  breakdown: { icon: string; label: string; id?: string };
  vehicleName: string;
  vehiclePlate: string;
  address: string;
  /** Who took the job. */
  responder: { name: string; mechanic: string; kind: 'garage' | 'technician'; phone: string; rating: number };
  /** The repair charge, the call-out fee and (if one was ordered through OnMart) the part. */
  fees: { repair: number; callout: number; part?: { name: string; shop: string; amount: number } };
  total: number;
  /** The owner's rating of the technician (1-5, 0 when not rated) and the reasons they ticked. */
  rating: number;
  tags: string[];
  /** OnGarage points this job earned (see marketplace/loyalty). */
  points?: { base: number; ratingBonus: number };
  /** Ended early: the owner cancelled on the way (the call-out fee is due), or the garage could not come (nothing is due). */
  cancelled?: { by: 'owner' | 'garage'; reason?: string };
  /** What the garage is owed, when it differs from `total` (a part the owner paid the shop for). */
  billed?: number;
  /** The garage's record of the money, once made, and the owner's answer to it. */
  payment?: JobPayment;
  payAnswer?: 'yes' | 'no';
};

/** The garage records what it received: about one time in four only part of it (nothing yet, for a cancellation fee). Simulated. */
export const simulatedRecord = (total: number, cancelled = false) => makePayment(total, Math.random() < 0.25 ? (cancelled ? 0 : Math.round((total * 0.6) / 50) * 50) : total);
/** After "වැරදියි" the garage puts its record right and sends it back. Simulated: a full record comes back as half, a part one as full. */
export const simulatedCorrection = (p: JobPayment): JobPayment => ({ ...makePayment(p.total, p.received >= p.total ? Math.round(p.total / 2) : p.total), confirm: 'pending', corrected: true });

/** One line on a cancelled SOS: why it ended, or where the call-out fee stands. */
export const sosCancelNote = (r: SOSRecord) => {
  const c = r.cancelled;
  if (!c) return '';
  if (c.by === 'garage' || r.total === 0) return `${c.reason ?? ''} ඔබට ගාස්තුවක් නැත.`.trim();
  if (!r.payment) return 'ගරාජය තවම ගෙවීම සටහන් කර නැත.';
  if (r.payAnswer === 'no') return 'ගරාජයේ ගෙවීම් සටහනට ඔබ එකඟ නැත.';
  return r.payment.balance > 0 ? `ඉතිරිය රු. ${r.payment.balance.toLocaleString('en-US')}` : 'ගාස්තුව ගෙවා ඇත.';
};

type SOSRecordsState = {
  records: SOSRecord[];
  addRecord: (record: SOSRecord) => void;
  answerPayment: (id: string, answer: 'yes' | 'no') => void;
};

const SOSRecordsContext = createContext<SOSRecordsState | null>(null);

export const SOSRecordsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [records, setRecords] = useState<SOSRecord[]>([]);
  // A job is recorded once, however many times the rating is re-submitted.
  const addRecord = useCallback((record: SOSRecord) => setRecords((prev) => (prev.some((r) => r.id === record.id) ? prev : [record, ...prev])), []);
  const answerPayment = useCallback((id: string, payAnswer: 'yes' | 'no') => setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, payAnswer } : r))), []);

  // SIMULATED: the garage's side of the money carries on after the SOS screen is closed. Replace with the backend's events.
  const { notify } = useNotice();
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach(clearTimeout);
      map.clear();
    };
  }, []);
  useEffect(() => {
    const once = (key: string, ms: number, run: () => void) => {
      if (!timers.current.has(key)) timers.current.set(key, setTimeout(run, ms));
    };
    records.forEach((r) => {
      const owes = r.total > 0 && r.cancelled?.by !== 'garage';
      if (owes && !r.payment)
        once(`${r.id}:record`, 6000, () => {
          const payment = simulatedRecord(r.billed ?? r.total, !!r.cancelled);
          setRecords((prev) => prev.map((x) => (x.id === r.id && !x.payment ? { ...x, payment } : x)));
          notify({ icon: '💰', title: 'ගරාජය ගෙවීම සටහන් කළා', body: 'Activity හි SOS වාර්තාවෙන් තහවුරු කරන්න.', tone: 'primary' });
        });
      if (r.payment && !r.payment.corrected && r.payAnswer === 'no')
        once(`${r.id}:fix`, 8000, () => {
          setRecords((prev) => prev.map((x) => (x.id === r.id && x.payment && x.payAnswer === 'no' ? { ...x, payment: simulatedCorrection(x.payment), payAnswer: undefined } : x)));
          notify({ icon: '📝', title: 'ගරාජය සටහන නිවැරදි කළා', body: 'Activity හි SOS වාර්තාවෙන් තහවුරු කරන්න.', tone: 'primary' });
        });
    });
  }, [records, notify]);

  return <SOSRecordsContext.Provider value={{ records, addRecord, answerPayment }}>{children}</SOSRecordsContext.Provider>;
};

export const useSOSRecords = () => {
  const ctx = useContext(SOSRecordsContext);
  if (!ctx) throw new Error('useSOSRecords must be used inside SOSRecordsProvider');
  return ctx;
};
