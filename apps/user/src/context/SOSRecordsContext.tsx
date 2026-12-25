import React, { createContext, useCallback, useContext, useState } from 'react';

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
  /** Ended early: the owner cancelled on the way (the call-out fee is due), or the garage could not come (nothing is due). `received`: what the garage recorded, once it has. */
  cancelled?: { by: 'owner' | 'garage'; reason?: string; received?: number; disputed?: boolean };
};

/** One line on a cancelled SOS: why it ended, or where the call-out fee stands. */
export const sosCancelNote = (r: SOSRecord) => {
  const c = r.cancelled;
  if (!c) return '';
  if (c.by === 'garage' || r.total === 0) return `${c.reason ?? ''} ඔබට ගාස්තුවක් නැත.`.trim();
  if (c.received === undefined) return 'ගරාජය තවම ගෙවීම සටහන් කර නැත.';
  if (c.disputed) return 'ගරාජයේ ගෙවීම් සටහනට ඔබ එකඟ නැත.';
  return c.received >= r.total ? 'ගාස්තුව ගෙවා ඇත.' : `ඉතිරිය රු. ${(r.total - c.received).toLocaleString('en-US')}`;
};

type SOSRecordsState = {
  records: SOSRecord[];
  addRecord: (record: SOSRecord) => void;
  /** The garage's record of the money arrives after the cancellation. */
  setReceived: (id: string, received: number, disputed: boolean) => void;
};

const SOSRecordsContext = createContext<SOSRecordsState | null>(null);

export const SOSRecordsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [records, setRecords] = useState<SOSRecord[]>([]);
  // A job is recorded once, however many times the rating is re-submitted.
  const addRecord = useCallback((record: SOSRecord) => setRecords((prev) => (prev.some((r) => r.id === record.id) ? prev : [record, ...prev])), []);
  const setReceived = useCallback((id: string, received: number, disputed: boolean) => setRecords((prev) => prev.map((r) => (r.id === id && r.cancelled ? { ...r, cancelled: { ...r.cancelled, received, disputed } } : r))), []);
  return <SOSRecordsContext.Provider value={{ records, addRecord, setReceived }}>{children}</SOSRecordsContext.Provider>;
};

export const useSOSRecords = () => {
  const ctx = useContext(SOSRecordsContext);
  if (!ctx) throw new Error('useSOSRecords must be used inside SOSRecordsProvider');
  return ctx;
};
