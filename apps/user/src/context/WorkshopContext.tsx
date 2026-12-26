import { flyTo } from '../utils/fly';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  agreedInPerson,
  linesOwnerBuys,
  approvedLines,
  type CustomerTag,
  claimBlockers,
  claimSplit,
  eligibilityOf,
  DEFAULT_WARRANTY_MONTHS,
  defaultFluids,
  fluidFromSub,
  isServiceCategory,
  kindFromSub,
  nextServiceDefaults,
  type ServiceDetails,
  stopFee,
  newWorkshopProgress,
  partMarketPrice,
  ownerPartsPending,
  pendingExtra,
  pendingRecon,
  canRequestCancel,
  makePayment,
  promiseAt,
  paymentDue,
  claimPayment as claimPay,
  reschedulePayment as reschedulePay,
  markPaymentMissed,
  answerClaim, answerNewDate,
  collectPayment,
  canRateCustomer,
  canRequestFit,
  cancelCompensationFor,
  RATING_DIMENSIONS,
  STANDARD_HANDOVER_CHECKS,
  warrantyEnd,
  workshopBill,
  type DiagnosisLine,
  type DiagnosisReport,
  type Dispute,
  type DimensionRating,
  type DisputeTopic,
  type GarageReview,
  type GuaranteeClaim,
  type PartType,
  type ReconRequest,
  type ExtraWorkRequest,
  type OwnerDecision,
  type WorkshopProgress,
  type SosFees,
  type VoiceNote } from '@ongarage/shared';
import { useNotice } from './NoticeContext';
import { MOCK_GARAGES, SPEED_WORKS, SAMPLE_UPLOAD_PHOTOS } from '../constants/mockData';

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

// Simulated garage (compressed). The garage app does these steps for real once there's a backend.
const RECEIVE_MS = 4000;
// The inspection takes an hour to a day in life; here the report comes about 40 s after the owner confirms the handover, with one short update on the way.
const DIAGNOSE_MS = 40000;
const INSPECTION_UPDATE_MS = 15000;
// How long the face-to-face talk takes when something was already waiting for an answer as the owner came to stay: long enough to switch back and see the request return.
const IN_PERSON_MS = 20000;
// How long the simulated garage takes to answer "I didn't agree" to a part, and to confirm a part the owner added.
const PART_DISPUTE_REPLY_MS = 15000;
const ADDED_PART_CONFIRM_MS = 20000;
// How long the simulated garage takes to check a part the owner hands in.
const PART_CHECK_MS = 10000;
/** Demo: how long a part the owner carries takes to reach the garage. */
const PART_BRING_MS = 8000;

/** The one reminder that the owner has a part to get (their own task, so it is said even to an owner at the garage). */
const partTask = (lines: DiagnosisLine[]) => {
  const mine = lines.filter((l) => l.kind === 'part' && l.source === 'owner');
  return mine.length ? { icon: '🔩', title: 'ඔබ කොටසක් ගෙන ආ යුතුයි', body: mine.map((l) => `${l.name} ×${l.qty}`).join(', '), tone: 'primary' as const } : null;
};
const REPAIR_MS = 8000;
const SCAN_MS = 5000;
/** How long the simulated garage waits before it records the payment by itself (a job from an SOS). */
const SOS_RECORD_MS = 30000;
const REWORK_MS = 4000;
const CLAIM_REPLY_MS = 5000;
const RECON_ASK_MS = 2500;
const REVIEW_REPLY_MS = 6000;
const DAY = 24 * HOUR;

/** The odometer readings the simulated garage finds (a backend keeps the real ones). */
const SEED_MILEAGE: Record<string, number> = { premio: 84500, alto: 61200, march: 47300 };

/** What the simulated garage records for a routine service: the kind, the fluids, the mileage and the next service. */
const simulatedService = (w: OwnerWorkshop): ServiceDetails => {
  const kind = kindFromSub(w.subService);
  const fluid = fluidFromSub(w.subService);
  const mileageKm = (SEED_MILEAGE[w.vehicleId ?? ''] ?? 60000) + 200;
  return { kind, fluids: kind === 'fluids' && fluid ? [fluid] : defaultFluids(kind), mileageKm, ...nextServiceDefaults(kind, mileageKm), notes: 'ඊළඟ සේවාව වෙනුවෙන් අයිතිකරුට මතක් කෙරේ.' };
};

/**
 * Simulated garage: partway through the repair of any new job it finds something more (an extra part and the work to fit it, with a
 * photo), once, so the owner can try the whole conversation: the request in the chat, the answer, and the work going on.
 */
const simulatedExtra = (w: OwnerWorkshop): ExtraWorkRequest => ({
  id: `x-${w.id}`,
  reason: 'වැඩ අතරතුර වාහනයේ ගුවන් පෙරහන (air filter) සම්පූර්ණයෙන්ම අවහිර වී ඇති බව පෙනුණා. අලුත් එකක් සවි කිරීම නිර්දේශ කරනවා.',
  photos: [SAMPLE_UPLOAD_PHOTOS[0]],
  lines: [
    { id: `x-${w.id}-l1`, kind: 'part', name: 'Air filter', qty: 1, partType: w.partType === 'Genuine' ? 'OEM' : (w.partType ?? 'OEM'), source: 'stock', price: 2400, photos: [SAMPLE_UPLOAD_PHOTOS[1]] },
    { id: `x-${w.id}-l2`, kind: 'labour', name: 'Filter fitting & housing clean', qty: 1, price: 800 },
  ],
  sentAt: Date.now(),
});

/** The receipt number printed on a closed job (a backend would issue these). */
const receiptNo = (closedAt: number, code: string) => {
  const d = new Date(closedAt);
  return `OG-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${code.slice(0, 4)}`;
};

/** Overall stars from the four dimensions, weighted like the trust score. */
export const overallFrom = (d: DimensionRating) => Math.round(RATING_DIMENSIONS.reduce((s, x) => s + d[x.id] * x.weight, 0) * 10) / 10;

/** One workshop job the owner follows: a confirmed direct booking or an accepted bid. */
export type InspectionUpdateKind = 'started' | 'moreTests' | 'outsideTest';
/** The garage's inspection, from the owner's confirmation of the handover to its report. It must say when the report is expected (one hour, three hours, today by a time, or tomorrow). */
export type Inspection = { startedAt: number; etaAt: number; previousEtaAt?: number; delayReason?: string; updates: { at: number; kind: InspectionUpdateKind; note?: string }[] };

export type ReceiptDisputeReason = 'notYet' | 'onTheWay';
/** `waiting`: for the garage's answer. `garageHasIt`: it says it does have the vehicle, with photos, for the owner to check. `onGarage`: with the OnGarage team. */
export type ReceiptDispute = { reason: ReceiptDisputeReason; at: number; respondBy: number; status: 'waiting' | 'garageHasIt' | 'onGarage'; photos?: string[] };
/** How long the garage has to answer before the dispute goes to OnGarage by itself. */
export const RECEIPT_REPLY_WITHIN_MS = 2 * 60 * 60 * 1000;

export type OwnerWorkshop = {
  /** The direct booking's or posted job's id. */
  id: string;
  /** The garage's own id (the owner's record with a garage is kept by it; the name is only for showing). */
  garageId?: string;
  garageName: string;
  categoryId: string;
  /** The agreed price: the bid, or the garage's estimate for a direct booking. */
  agreedPrice: number;
  scheduledAt: number;
  doorstep: boolean;
  warrantyMonths: number;
  progress: WorkshopProgress;
  /** Shown in history when it isn't the category name (e.g. a past job). */
  title?: string;
  /** A job stopped at the report: when the owner took the vehicle back. */
  collectedAt?: number;
  icon?: string;
  vehicleId?: string;
  /** The sub-service the owner booked (for the Service category: Full Service, Oil Change, a fluid…). */
  subService?: string;
  /** The part type the owner asked for (bids); Genuine may need a Recon approval. */
  partType?: PartType;
  /** Who did the work (the garage assigns them; rated separately). */
  technician?: string;
  /** The owner saw the job close (it then moves to their completed list). */
  acknowledged?: boolean;
  /** The owner said (in the chat) whether the vehicle was really handed over: yes / no; unset until they answer. */
  receiptConfirmed?: boolean;
  inspection?: Inspection;
  /** The owner said the garage does not have the vehicle: the job is on hold until it is settled. */
  receiptDispute?: ReceiptDispute;
  receiptNo?: string;
  /** The owner's review, and later the garage's public reply. */
  review?: GarageReview;
  /** Parts the owner says they never agreed to (by line id): on hold, not asked for or bought, until the garage answers. */
  partDisputes?: Record<string, { at: number }>;
  /** The owner said they paid, before the garage recorded it (a job from an SOS). */
  saidPaidAt?: number;
  /** Parts the owner added because the technician asked in person and had not recorded them yet: not agreed work and not charged until the garage confirms. */
  addedParts?: { id: string; name: string; qty: number; photos?: string[]; at: number }[];
  /** Parts the garage asked the owner to buy (OnMart), by line id, once a shop verified the purchase. */
  partsBought?: Record<string, { shopName: string; amount: number; at: number; partType?: PartType; atGarage?: boolean }>;
  /** After buying: the owner hands the part to the garage, which says it is the right one or why not. Only a right part counts as done. */
  partChecks?: Record<string, { state: 'checking' | 'right' | 'wrong'; reason?: string; at: number }>;
  /** The offer the job was booked with and what it took off the garage's estimate (agreedPrice is already the lower price). */
  offer?: { title: string; icon: string; amount: number };
};

export type WorkshopStart = Omit<OwnerWorkshop, 'progress' | 'warrantyMonths' | 'acknowledged' | 'receiptConfirmed' | 'receiptDispute' | 'inspection' | 'receiptNo' | 'review' | 'technician'> & {
  warrantyMonths?: number;
  /** Booked with a Premier garage: covered by the OnGarage Guarantee. */
  protectedJob?: boolean;
  /** The owner's answer at booking: they stay with the vehicle during the work. */
  stays?: boolean;
  /** The job came from an SOS: its fees, already agreed, and the vehicle already handed over with the owner's code. */
  sosFees?: SosFees;
};

export type RatingInput = { dimensions: DimensionRating; technician?: number; text: string };

type WorkshopState = {
  workshops: Record<string, OwnerWorkshop>;
  /** "I didn't agree to this part" (and taking that back, before the garage answers). */
  disputePart: (id: string, lineId: string, disputed: boolean) => void;
  /** "The technician asked me for a part": the garage is asked to confirm it. Returns the part's id. */
  addPart: (id: string, input: { name: string; qty: number; photos?: string[] }) => void;
  /** The owner left the garage, or came back to stay: it changes only what happens from now on. */
  setStays: (id: string, stays: boolean) => void;
  /** A booking was confirmed / a bid accepted: the job follows the workshop steps. */
  startWorkshop: (start: WorkshopStart) => void;
  /** Approve some or all diagnosis lines (none = only the agreed work). */
  approveDiagnosis: (id: string, approvedLineIds: string[]) => void;
  /** Answer extra work the garage found mid-repair (none approved = carry on without it). */
  decideExtra: (id: string, extraId: string, approvedLineIds: string[]) => void;  /** Genuine unavailable: allow Recon (cheaper) or wait for Genuine. */
  decideRecon: (id: string, reconId: string, approve: boolean) => void;
  /** OnGarage Guarantee claim on a protected job the garage couldn't put right. */
  claimGuarantee: (id: string, reason: string, amount: number, photos?: string[]) => void;
  /** Rate a closed job: the garage on four dimensions, and the technician. */
  rateJob: (id: string, input: RatingInput) => void;
  /** Decline the diagnosis: the job ends and only the inspection fee is due. */
  declineDiagnosis: (id: string) => void;
  /** The vehicle of a stopped job is back with the owner. */
  collectStopped: (id: string) => void;
  /** Change an answer already given while the repair is still running (the lines ticked, or Recon yes / no); the chat line is rewritten. */
  changeDiagnosisDecision: (id: string, approvedLineIds: string[]) => void;
  changeExtraDecision: (id: string, extraId: string, approvedLineIds: string[]) => void;
  changeReconDecision: (id: string, reconId: string, approve: boolean) => void;
  /** Answer the garage's record of a part-payment: agree to it (and the promised date), or dispute it with a note. */
  confirmPayment: (id: string, ok: boolean, note?: string) => void;
  /** Answer a garage's rating of the owner: a reply shown with it, or a dispute (it stays out of the public record until settled). */
  replyToCustomerRating: (id: string, text: string) => void;
  disputeCustomerRating: (id: string, note: string) => void;
  /** The owner says they paid the balance: the garage confirms it (then it is received) or denies it. */
  claimPayment: (id: string) => void;
  /** After the garage said the promised day passed without payment: the owner names a new day. */
  reschedulePayment: (id: string, at: number) => void;
  /** Ask the garage to fit another part to the vehicle (the garage accepts or declines it). */
  requestFit: (id: string, input: { partName: string; supply: 'owner' | 'garage'; note?: string }) => void;
  /** Ask the garage to cancel the job (before handover): it approves and states its compensation for the work done so far. */
  requestCancel: (id: string, input: { reason: string; note?: string }) => void;
  /** Change the reason / note of a request the garage has not answered yet (true when it could be changed). */
  editCancelRequest: (id: string, input: { reason: string; note?: string }) => boolean;
  /** Take the request back: the work carries on. */
  withdrawCancel: (id: string) => void;
  /** The garage stated its compensation and the owner accepts it: the job is cancelled (and the garage may be rated). */
  confirmCancel: (id: string, input: { rating?: number }) => void;
  /** The owner opened their code at handover; the garage scans it (simulated). */
  showCloseCode: (id: string) => void;
  /** "I have paid", on a job from an SOS: the garage then records it. */
  sayPaid: (id: string) => void;
  /** The owner opens the bill the garage sent: only then can their closing code be made. */
  openBill: (id: string) => void;
  /** The owner dismissed the closing screen. */
  acknowledgeClosed: (id: string) => void;
  /** The owner confirms (or denies) that the vehicle was handed over to the garage. */
  confirmReceived: (id: string, ok: boolean) => void;
  /** "No, they do not have my vehicle": holds the job and asks the garage. */
  disputeReceipt: (id: string, reason: ReceiptDisputeReason) => void;
  escalateReceipt: (id: string) => void;
  /** While the handover is disputed the owner may end the job with no fee. */
  cancelDisputedReceipt: (id: string) => void;
  reportProblem: (id: string, topic: DisputeTopic, text: string, photos?: string[]) => void;
  /** Rework didn't fix it, or the garage won't: OnGarage steps in (admin app). */
  escalate: (id: string) => void;
  claimWarranty: (id: string, text: string, photos?: string[], voiceNotes?: VoiceNote[]) => void;
  /** A part the garage asked the owner to buy was bought at a shop (the shop verified the purchase code). */
  markPartBought: (id: string, lineId: string, info: { shopName: string; amount: number; partType?: PartType; atGarage?: boolean }) => void;
  /** The part went back to the shop: the job needs it again. */
  unmarkPartBought: (id: string, lineId: string) => void;
  /** The owner gave a bought part to the garage, to be checked. */
};

const WorkshopContext = createContext<WorkshopState | null>(null);

// A drawn stand-in for the garage's photo of the old disc, until the garage app sends real ones.
// A drawn stand-in for the garage's photo of the old disc. PNG, because a phone's Image does not draw SVG.
const WORN_DISC = 'data:image/png;base64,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';

// What the simulated garage finds, by service category.
const FINDINGS: Record<string, { findings: string; part: string; labour?: [string, number] }> = {
  '1': { findings: 'එන්ජින් මවුන්ට් එක ඉරිතලා ඇත, ඔයිල් ෆිල්ටරයද මාරු කළ යුතුයි.', part: 'Engine mount', labour: ['Engine bay cleaning', 1500] },
  '2': { findings: 'ඇල්ටනේටරය චාජ් කරන්නේ අඩුවෙන්. වයරින් කනෙක්ටරයක් දිරාපත් වී ඇත.', part: 'Wiring connector', labour: ['Charging system test', 1200] },
  '4': { findings: 'AC ගෑස් අඩුයි, කැබින් ෆිල්ටරය අපිරිසිදුයි.', part: 'Cabin filter', labour: ['AC gas refill', 3500] },
  '5': { findings: 'O2 සෙන්සරය දෝෂ කේතයක් පෙන්වයි (P0135). ECU remap එකට පෙර මාරු කළ යුතුයි.', part: 'O2 sensor' },
  '7': { findings: 'ඉදිරිපස බ්‍රේක් පෑඩ් 2mm දක්වා ගෙවී ඇත, බ්‍රේක් ද්‍රවය අඳුරුයි.', part: 'Brake pads (front)', labour: ['Brake fluid flush', 1800] },
  '11': { findings: 'බැටරිය 9.8V දක්වා බැස ඇත, ටර්මිනල් මලකඩ කා ඇත.', part: 'Battery terminals' },
};
const findingFor = (categoryId: string) => FINDINGS[categoryId] ?? { findings: 'ඔයිල් ෆිල්ටරය සහ එයාර් ෆිල්ටරය මාරු කළ යුතුයි.', part: 'Oil filter', labour: ['General inspection', 1000] };

const simulatedDiagnosis = (w: OwnerWorkshop): DiagnosisReport => {
  const f = findingFor(w.categoryId);
  // The garage quotes the type the owner asked for (garage's choice → OEM).
  const t: PartType = w.partType && w.partType !== 'GarageChoice' ? w.partType : 'OEM';
  const lines: DiagnosisLine[] = [{ id: `${w.id}-l1`, kind: 'part', name: f.part, qty: 1, partType: t, source: 'order', price: partMarketPrice(f.part, t) }];
  if (f.labour) lines.push({ id: `${w.id}-l2`, kind: 'labour', name: f.labour[0], qty: 1, price: f.labour[1], ...(__DEV__ ? { hours: 2, hourlyRate: f.labour[1] / 2 } : {}) });
  return {
    findings: f.findings,
    photos: [SAMPLE_UPLOAD_PHOTOS[0]],
    lines,
    revisedTotal: w.agreedPrice + lines.reduce((s, l) => s + l.price, 0),
    finishBy: Date.now() + 6 * HOUR,
    sentAt: Date.now(),
  };
};

/** Who the simulated garage puts on the job. */
const technicianFor = (garageName: string) => (garageName.startsWith('TOPCODE') ? 'කසුන් ජයසිංහ' : garageName.startsWith('Speed Works') ? 'රුවන් පෙරේරා' : 'චමින්ද සිල්වා');

/** Past jobs (closed with the owner's code), for history, receipts and warranty. */
const pastJob = (o: {
  id: string;
  title: string;
  icon: string;
  garageName: string;
  categoryId: string;
  vehicleId: string;
  daysAgo: number;
  warrantyMonths: number;
  labour: number;
  parts: { name: string; type: PartType; price: number }[];
  review?: GarageReview;
  protectedJob?: boolean;
  service?: ServiceDetails;
  /** Seed: part of the bill was paid and the rest was promised for `promisedDaysAgo` days ago (so it is overdue). */
  unpaid?: { received: number; promisedDaysAgo: number };
  /** Seed: what the garage said about the owner. */
  rating?: { stars: number; tags: CustomerTag[]; note?: string };
}): OwnerWorkshop => {
  const closedAt = Date.now() - o.daysAgo * DAY;
  const base = newWorkshopProgress();
  const lines: DiagnosisLine[] = o.parts.map((p, i) => ({ id: `${o.id}-p${i}`, kind: 'part', name: p.name, qty: 1, partType: p.type, source: 'stock', price: p.price }));
  const progress: WorkshopProgress = {
    ...base,
    stage: 'closed',
    protected: o.protectedJob,
    receivedAt: closedAt - 5 * HOUR,
    checkInPhotos: SAMPLE_UPLOAD_PHOTOS.slice(1),
    diagnosis: { findings: o.title, lines, revisedTotal: o.labour + lines.reduce((s, l) => s + l.price, 0), finishBy: closedAt, sentAt: closedAt - 4 * HOUR },
    decision: { approvedLineIds: lines.map((l) => l.id), declinedLineIds: [], decidedAt: closedAt - 4 * HOUR },
    closedAt,
    warrantyUntil: warrantyEnd(closedAt, o.warrantyMonths),
  };
  const bill = workshopBill(o.labour, progress);
  progress.handover = {
    checklist: [...lines.map((l) => l.name), ...STANDARD_HANDOVER_CHECKS].map((label) => ({ label, done: true })),
    oldPartsKept: true,
    afterPhotos: [SAMPLE_UPLOAD_PHOTOS[2]],
    bill,
    readyAt: closedAt - 30 * MIN,
    service: o.service,
  };
  if (o.rating) progress.customerRating = { id: `cr-${o.id}`, jobId: o.id, garage: o.garageName, at: closedAt + DAY, ...o.rating };
  if (o.unpaid) progress.payment = { ...makePayment(bill.total, o.unpaid.received, { promisedAt: promiseAt(-o.unpaid.promisedDaysAgo), now: closedAt }), confirm: 'confirmed' };
  return {
    id: o.id,
    title: o.title,
    icon: o.icon,
    garageId: MOCK_GARAGES.find((g) => g.name === o.garageName)?.id,
    garageName: o.garageName,
    categoryId: o.categoryId,
    vehicleId: o.vehicleId,
    agreedPrice: o.labour,
    scheduledAt: closedAt - 6 * HOUR,
    doorstep: false,
    warrantyMonths: o.warrantyMonths,
    technician: technicianFor(o.garageName),
    progress,
    acknowledged: true,
    receiptNo: receiptNo(closedAt, base.closeCode),
    review: o.review,
  };
};

// Dev server only: one closed job that shows what the other demo jobs do not: extra work approved by phone, a declined line and a part the owner bought.
const approvalDemo = (): OwnerWorkshop => {
  const job = pastJob({ id: 'h9', title: 'ටයිමිං බෙල්ට් මාරුව', icon: '⚙️', garageName: 'AutoTech Motors', categoryId: '14', vehicleId: 'premio', daysAgo: 5, warrantyMonths: 6, labour: 8500, parts: [{ name: 'Timing belt kit', type: 'Genuine', price: 14500 }] });
  const p = job.progress;
  const closedAt = p.closedAt!;
  const declined: DiagnosisLine = { id: 'h9-no', kind: 'part', name: 'Water pump', qty: 1, partType: 'OEM', source: 'stock', price: 9800 };
  const own: DiagnosisLine = { id: 'h9-own', kind: 'part', name: 'Drive belt', qty: 1, partType: 'OEM', source: 'owner', price: 3200 };
  const seal: DiagnosisLine = { id: 'h9-x', kind: 'part', name: 'Crankshaft oil seal', qty: 1, partType: 'OEM', source: 'stock', price: 1900 };
  p.diagnosis = { ...p.diagnosis!, lines: [...p.diagnosis!.lines, own, declined] };
  p.decision = { ...p.decision!, approvedLineIds: [...p.decision!.approvedLineIds, own.id], declinedLineIds: [declined.id] };
  p.extras = [{ id: 'h9-extra', reason: 'තෙල් කාන්දුවක්', lines: [seal], sentAt: closedAt - 3 * HOUR, decision: { approvedLineIds: [seal.id], declinedLineIds: [], decidedAt: closedAt - 2 * HOUR, via: 'phone' } }];
  p.handover = { ...p.handover!, bill: workshopBill(job.agreedPrice, p) };
  job.partsBought = { [own.id]: { shopName: 'Galle Auto Parts', amount: 3200, at: closedAt - 5 * HOUR } };
  return job;
};

const HISTORY: OwnerWorkshop[] = [
  ...(__DEV__ ? [approvalDemo()] : []),
  pastJob({
    id: 'h3', title: 'Full service', icon: '🛠️', garageName: 'AutoTech Motors', categoryId: '14', vehicleId: 'premio',
    service: { kind: 'full', fluids: ['engineOil', 'transmission', 'brakeFluid', 'powerSteering'], mileageKm: 70200, nextServiceKm: 80200, nextServiceAt: Date.now() - 12 * DAY, notes: 'සියලු තරල මාරු කළා, ගුවන් පෙරහන පිරිසිදු කළා.' },
    daysAgo: 190, warrantyMonths: 3, labour: 7500, parts: [{ name: 'Engine oil 4L', type: 'Genuine', price: 8200 }, { name: 'Oil filter', type: 'Genuine', price: 1650 }, { name: 'Brake fluid', type: 'OEM', price: 1400 }],
  }),
  pastJob({
    id: 'h1', title: 'සම්පූර්ණ සින්තටික් ඔයිල් මාරුව', icon: '🛢️', garageName: 'AutoTech Motors', categoryId: '14', vehicleId: 'premio',
    service: { kind: 'oil', fluids: ['engineOil'], mileageKm: 79800, nextServiceKm: 84800, nextServiceAt: Date.now() + 6 * DAY, notes: 'තෙල් පෙරහන මාරු කළා. ටයර් පීඩනය හරි.' },
    rating: { stars: 5, tags: ['paidOnTime', 'polite'] },
    daysAgo: 24, warrantyMonths: 3, protectedJob: true, labour: 4650, parts: [{ name: 'Engine oil 4L', type: 'Genuine', price: 8200 }, { name: 'Oil filter', type: 'Genuine', price: 1650 }],
    review: {
      id: 'rv-h1', customer: 'Akila Drishan', rating: 4.6, dimensions: { quality: 5, pricing: 4, onTime: 5, communication: 4 }, technician: { name: 'චමින්ද සිල්වා', rating: 5 },
      text: 'ඉක්මනින් කළා, පරණ ෆිල්ටරය පෙන්නුවා.', at: Date.now() - 23 * DAY, reply: { text: 'ස්තූතියි! ඊළඟ සේවාව 5,000 km න්.', at: Date.now() - 22 * DAY },
    },
  }),
  pastJob({
    id: 'h2', title: 'ඉදිරි බ්‍රේක් පෑඩ් මාරු කිරීම', icon: '🛑', garageName: 'City Brake Center', categoryId: '7', vehicleId: 'premio',
    daysAgo: 62, warrantyMonths: 1, labour: 2400, parts: [{ name: 'Brake pads (front)', type: 'OEM', price: 5800 }],
    // Paid in part; the rest was promised a day ago: the (simulated) garage reports it as not received and the owner names a new day.
    unpaid: { received: 5000, promisedDaysAgo: 1 },
    rating: { stars: 2, tags: ['unpaid'], note: 'ඉතිරි මුදල තවම ගෙවා නැත.' },
  }),
  // Demo: other vehicles with a next service overdue, due today, close and far off, for the Account tab's list.
  pastJob({
    id: 'h4', title: 'Oil change', icon: '🛢️', garageName: 'AutoTech Motors', categoryId: '14', vehicleId: 'alto',
    service: { kind: 'oil', fluids: ['engineOil'], mileageKm: 61200, nextServiceKm: 66200, nextServiceAt: Date.now() - 9 * DAY },
    daysAgo: 175, warrantyMonths: 3, labour: 1800, parts: [{ name: 'Engine oil 3L', type: 'Genuine', price: 5400 }],
  }),
  pastJob({
    id: 'h5', title: 'Oil change', icon: '🛢️', garageName: 'City Brake Center', categoryId: '14', vehicleId: 'tuk',
    service: { kind: 'oil', fluids: ['engineOil'], mileageKm: 38400, nextServiceKm: 41400, nextServiceAt: Date.now() },
    daysAgo: 92, warrantyMonths: 3, labour: 900, parts: [{ name: 'Engine oil 1L', type: 'Genuine', price: 2100 }],
  }),
  pastJob({
    id: 'h6', title: 'Full service', icon: '🛢️', garageName: 'AutoTech Motors', categoryId: '14', vehicleId: 'vezel',
    service: { kind: 'full', fluids: ['engineOil'], mileageKm: 54800, nextServiceKm: 64800, nextServiceAt: Date.now() + 3 * DAY },
    daysAgo: 180, warrantyMonths: 3, labour: 7500, parts: [{ name: 'Engine oil 4L', type: 'Genuine', price: 9200 }],
  }),
  pastJob({
    id: 'h7', title: 'Oil change', icon: '🛢️', garageName: 'AutoTech Motors', categoryId: '14', vehicleId: 'hiace',
    service: { kind: 'oil', fluids: ['engineOil'], mileageKm: 142000, nextServiceKm: 147000, nextServiceAt: Date.now() + 75 * DAY },
    daysAgo: 15, warrantyMonths: 3, labour: 3200, parts: [{ name: 'Engine oil 7L', type: 'Genuine', price: 14500 }],
  }),
];

/** Seed: a direct booking (see BookingsContext) whose diagnosis waits for the owner. */
/** Demo, with late payments switched on: a new job at the garage that is owed, ready to hand over, so the old balance line can be seen. */
const oldBalanceDemo = (): OwnerWorkshop => {
  const job = pastJob({ id: 'h10', title: 'බ්‍රේක් ඔයිල් මාරුව', icon: '🛑', garageName: 'City Brake Center', categoryId: '7', vehicleId: 'premio', daysAgo: 0, warrantyMonths: 1, labour: 1500, parts: [{ name: 'Brake fluid', type: 'OEM', price: 1800 }] });
  return { ...job, acknowledged: false, receiptNo: undefined, receiptConfirmed: true, progress: { ...job.progress, stage: 'readyForHandover', closedAt: undefined, warrantyUntil: undefined, billSharedAt: Date.now() } };
};
const LATE_DEMO = __DEV__ && process.env.EXPO_PUBLIC_SHOW_LATE_PAYMENT === '1';

export const SEED_WORKSHOP_ID = 'db-seed';
const seedWorkshop = (): OwnerWorkshop => {
  const base: OwnerWorkshop = {
    id: SEED_WORKSHOP_ID,
    garageId: MOCK_GARAGES.find((g) => g.name === SPEED_WORKS.name)?.id,
    garageName: SPEED_WORKS.name,
    categoryId: '7',
    vehicleId: 'premio',
    agreedPrice: 3800,
    scheduledAt: Date.now() - 2 * HOUR,
    doorstep: false,
    warrantyMonths: DEFAULT_WARRANTY_MONTHS,
    progress: newWorkshopProgress(),
    technician: technicianFor(SPEED_WORKS.name),
    // Its report is already waiting, so the owner has confirmed the handover (a report cannot come before that).
    receiptConfirmed: true,
  };
  return {
    ...base,
    progress: {
      ...base.progress,
      stage: 'awaitingApproval',
      receivedAt: Date.now() - 100 * MIN,
      checkInPhotos: SAMPLE_UPLOAD_PHOTOS.slice(1),
      diagnosis: { ...simulatedDiagnosis(base), sentAt: Date.now() - 20 * MIN, mileageKm: SEED_MILEAGE.premio },
    },
  };
};

/**
 * Workshop jobs as the owner follows them: received → diagnosis → the owner approves
 * all, some or none → repair → handover → closed with the owner's code → warranty.
 * The garage's side is simulated with the same rules as the garage app.
 */
export const WorkshopProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { notify } = useNotice();
  const [workshops, setWorkshops] = useState<Record<string, OwnerWorkshop>>(() => ({
    [SEED_WORKSHOP_ID]: seedWorkshop(),
    ...Object.fromEntries(HISTORY.map((h) => [h.id, h])),
    ...(LATE_DEMO ? { h10: oldBalanceDemo() } : {}),
  }));
  const live = useRef(workshops);
  live.current = workshops;

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const patch = useCallback(
    (id: string, change: Partial<WorkshopProgress>) =>
      // A cancelled job, or one with a cancellation request open, is on hold: the simulated garage does nothing more on it.
      setWorkshops((prev) => (prev[id] && ((!prev[id].progress.cancelled && !prev[id].progress.cancelRequest) || 'cancelled' in change || 'cancelRequest' in change) ? { ...prev, [id]: { ...prev[id], progress: { ...prev[id].progress, ...change, ...(change.stage === 'repairing' && !prev[id].progress.workStartedAt ? { workStartedAt: Date.now() } : {}) } } } : prev)),
    []
  );
  const patchJob = useCallback(
    (id: string, change: Partial<OwnerWorkshop>) => setWorkshops((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], ...change } } : prev)),
    []
  );
  const collectStopped = useCallback((id: string) => patchJob(id, { collectedAt: Date.now() }), [patchJob]);
  const stageOf = (id: string) => live.current[id]?.progress.stage;

  const changeDiagnosisDecision = useCallback(
    (id: string, approvedLineIds: string[]) => {
      const w = live.current[id];
      const d = w?.progress.diagnosis;
      if (!w || !d || !w.progress.decision || w.progress.decision.via === 'inPerson' || w.progress.stage !== 'repairing' || w.progress.cancelRequest) return;
      patch(id, { decision: { ...w.progress.decision, approvedLineIds, declinedLineIds: d.lines.map((l) => l.id).filter((x) => !approvedLineIds.includes(x)), decidedAt: Date.now() } });
      notify({ icon: '✏️', title: 'ඔබගේ අනුමැතිය වෙනස් කළා', body: `${w.garageName} යාවත්කාලීන කළ අනුමැතිය අනුව වැඩ කරයි.`, tone: 'primary' });
    },
    [notify, patch]
  );

  const changeExtraDecision = useCallback(
    (id: string, extraId: string, approvedLineIds: string[]) => {
      const w = live.current[id];
      const x = w?.progress.extras?.find((e) => e.id === extraId);
      if (!w || !x?.decision || x.decision.via === 'inPerson' || w.progress.stage !== 'repairing' || w.progress.cancelRequest) return;
      const decision = { ...x.decision, approvedLineIds, declinedLineIds: x.lines.map((l) => l.id).filter((l) => !approvedLineIds.includes(l)), decidedAt: Date.now() };
      patch(id, { extras: w.progress.extras!.map((e) => (e.id === extraId ? { ...e, decision } : e)) });
      notify({ icon: '✏️', title: 'අමතර වැඩ පිළිබඳ තීරණය වෙනස් කළා', body: `${w.garageName} යාවත්කාලීන කළ තීරණය අනුව වැඩ කරයි.`, tone: 'primary' });
    },
    [notify, patch]
  );

  const changeReconDecision = useCallback(
    (id: string, reconId: string, approve: boolean) => {
      const w = live.current[id];
      const r = w?.progress.recon?.find((x) => x.id === reconId);
      if (!w || !r || r.status === 'pending' || (r.status === 'approved') === approve || w.progress.stage !== 'repairing' || w.progress.cancelRequest) return;
      const recon = w.progress.recon!.map((x) => (x.id === reconId ? { ...x, status: approve ? ('approved' as const) : ('declined' as const), decidedAt: Date.now() } : x));
      // Approved: the line becomes Recon at the Recon price; changed back to Genuine, it returns to the Genuine price.
      const swap = (lines: DiagnosisLine[]) =>
        lines.map((l) => (r.lineIds.includes(l.id) ? (approve ? { ...l, partType: 'Recon' as const, price: r.reconPrice } : { ...l, partType: 'Genuine' as const, price: r.genuinePrice }) : l));
      patch(id, {
        recon,
        diagnosis: w.progress.diagnosis ? { ...w.progress.diagnosis, lines: swap(w.progress.diagnosis.lines) } : undefined,
        extras: w.progress.extras?.map((x) => ({ ...x, lines: swap(x.lines) })),
      });
      notify({ icon: '✏️', title: approve ? 'Recon අනුමත කළා' : 'Genuine සඳහා බලා සිටිනවා', body: `${w.garageName} ඔබගේ නව තීරණය අනුව වැඩ කරයි.`, tone: 'primary' });
    },
    [notify, patch]
  );

  /** Set below, once the simulated garage's steps exist: carries the job on after a cancellation request was withdrawn. */
  const resumeRef = useRef<(id: string) => void>(() => {});
  const carryOnRef = useRef<(id: string) => void>(() => {});

  const confirmPayment = useCallback(
    (id: string, ok: boolean, note?: string) => {
      const w = live.current[id];
      const pay = w?.progress.payment;
      if (!w || !pay || pay.confirm !== 'pending') return;
      patch(id, { payment: { ...pay, confirm: ok ? 'confirmed' : 'disputed', disputeNote: ok ? undefined : note?.trim() || undefined, decidedAt: Date.now() } });
      notify(
        ok
          ? { icon: '✅', title: 'ගෙවීම් සටහන තහවුරු කළා', body: `ඉතිරි රු. ${pay.balance.toLocaleString('en-US')} ක් ${w.garageName} ට පොරොන්දු දිනයට ගෙවන්න.`, tone: 'success' }
          : { icon: '⚠️', title: 'ගෙවීම් සටහනට එකඟ නොවන බව දැනුම් දුන්නා', body: `${w.garageName} ඔබගේ සටහන සලකා බලයි.`, tone: 'primary' }
      );
    },
    [notify, patch]
  );

  const replyToCustomerRating = useCallback(
    (id: string, text: string) => {
      const r = live.current[id]?.progress.customerRating;
      if (!r || r.reply || !text.trim()) return;
      patch(id, { customerRating: { ...r, reply: { text: text.trim(), at: Date.now() } } });
    },
    [patch]
  );

  const disputeCustomerRating = useCallback(
    (id: string, note: string) => {
      const r = live.current[id]?.progress.customerRating;
      if (!r || r.dispute || !note.trim()) return;
      patch(id, { customerRating: { ...r, dispute: { note: note.trim(), at: Date.now(), status: 'open' } } });
      notify({ icon: '⚠️', title: 'ගැටලුව ඉදිරිපත් කළා', body: 'OnGarage සලකා බලයි — එතෙක් එම ශ්‍රේණිගත කිරීම ඔබගේ පොදු වාර්තාවට ගණන් නොගනී.', tone: 'primary' });
    },
    [notify, patch]
  );

  const claimPayment = useCallback(
    (id: string) => {
      const w = live.current[id];
      const pay = w?.progress.payment;
      if (!w || !pay || pay.balance <= 0 || pay.claim?.status === 'pending') return;
      patch(id, { payment: claimPay(pay, pay.balance) });
      notify({ icon: '🧾', title: 'ගෙවූ බව දැනුම් දුන්නා', body: `${w.garageName} තහවුරු කරන තුරු බලා සිටින්න.`, tone: 'primary' });
      // Simulated garage: confirms the payment a little later.
      later(() => {
        const cur = live.current[id]?.progress.payment;
        if (cur?.claim?.status !== 'pending') return;
        patch(id, { payment: answerClaim(cur, true) });
        notify({ icon: '✅', title: `${w.garageName} ගෙවීම තහවුරු කළා`, body: 'ඔබගේ ගෙවීම ලැබුණු බව සටහන් විය.', tone: 'success' });
      }, 6000);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later, notify, patch]
  );

  const reschedulePayment = useCallback(
    (id: string, at: number) => {
      const w = live.current[id];
      const pay = w?.progress.payment;
      if (!w || !pay || pay.balance <= 0) return;
      const moved = reschedulePay(pay, at);
      patch(id, { payment: moved });
      // Simulated garage: agrees to wait a few seconds later.
      if (moved.newDate === 'pending') {
        later(() => {
          const cur = live.current[id]?.progress.payment;
          if (cur?.newDate !== 'pending') return;
          patch(id, { payment: answerNewDate(cur, true) });
          notify({ icon: '🤝', title: `${w.garageName} නව දිනයට එකඟ විය`, body: 'එදින දක්වා ඔබට මෙම ගරාජයෙන් පමණක් වෙන් කළ හැකියි.', tone: 'primary' });
        }, 6000);
      }
      notify({ icon: '📅', title: 'නව ගෙවීම් දිනය දැනුම් දුන්නා', body: `${w.garageName} ට ඉතිරි රු. ${pay.balance.toLocaleString('en-US')} ක් එදින ගෙවන බව දැන්වුවා.`, tone: 'primary' });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later, notify, patch]
  );

  // Simulated garage: a balance whose promised day has passed without payment is reported as not received (the garage owner marks it at the end of the day).
  useEffect(() => {
    later(() => {
      for (const w of Object.values(live.current)) {
        const pay = w.progress.payment;
        if (!pay || paymentDue(pay) !== 'overdue' || pay.confirm !== 'confirmed' || pay.missedAt || pay.claim?.status === 'pending') continue;
        patch(w.id, { payment: markPaymentMissed(pay) });
        notify({ icon: '⏰', title: `${w.garageName}: ගෙවීම ලැබී නැත`, body: `ඉතිරි රු. ${pay.balance.toLocaleString('en-US')} ක් — ගෙවන්න හෝ නව දිනයක් දන්වන්න.`, tone: 'danger' });
      }
    }, 9000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const requestFit = useCallback(
    (id: string, input: { partName: string; supply: 'owner' | 'garage'; note?: string }) => {
      const w = live.current[id];
      if (!w || !canRequestFit(w.progress)) return;
      const request = { id: `fit-${Date.now()}`, partName: input.partName.trim(), supply: input.supply, note: input.note?.trim() || undefined, status: 'requested' as const, requestedAt: Date.now() };
      patch(id, { fitRequests: [...(w.progress.fitRequests ?? []), request] });
      // Simulated garage: accepts a few seconds later (waits while a cancellation request holds the job).
      const answer = () => {
        const cur = live.current[id];
        const r = cur?.progress.fitRequests?.find((x) => x.id === request.id);
        if (!cur || !r || r.status !== 'requested') return;
        if (cur.progress.cancelRequest) return later(answer, 4000);
        patch(id, { fitRequests: cur.progress.fitRequests!.map((x) => (x.id === request.id ? { ...x, status: 'accepted' as const, decidedAt: Date.now() } : x)) });
        notify({ icon: '✅', title: `${cur.garageName} ඉල්ලීම පිළිගත්තා`, body: `${request.partName} සවි කරයි — මිල චැට් එකේ දැනුම් දෙයි.`, tone: 'success' });
      };
      later(answer, 6000);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patch, later]
  );

  const requestCancel = useCallback(
    (id: string, input: { reason: string; note?: string }) => {
      const w = live.current[id];
      if (!w || !canRequestCancel(w.progress)) return;
      const requestedAt = Date.now();
      patch(id, { cancelRequest: { status: 'requested', requestedAt, reason: input.reason, note: input.note?.trim() || undefined } });
      notify({ icon: '📨', title: 'අවලංගු කිරීමේ ඉල්ලීම යැවුවා', body: `${w.garageName} ට දැනුම් දුන්නා — වන්දිය ගැන පිළිතුර බලාපොරොත්තුවෙන්.`, tone: 'primary' });
      // Simulated garage: approves a few seconds later and states what it charges for the work done so far.
      later(() => {
        const cur = live.current[id];
        const req = cur?.progress.cancelRequest;
        if (!cur || !req || req.status !== 'requested' || req.requestedAt !== requestedAt) return;
        const { amount, workDone } = cancelCompensationFor(cur.progress, cur.agreedPrice);
        patch(id, { cancelRequest: { ...req, status: 'quoted', compensation: amount, workDone, quotedAt: Date.now() } });
        notify({ icon: '💰', title: `${cur.garageName} ඔබගේ ඉල්ලීමට පිළිතුරු දුන්නා`, body: `වන්දිය රු. ${amount.toLocaleString('en-US')} — සලකා බලා තීරණය කරන්න.`, tone: 'primary' });
      }, 7000);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patch, later]
  );

  const editCancelRequest = useCallback(
    (id: string, input: { reason: string; note?: string }) => {
      const req = live.current[id]?.progress.cancelRequest;
      if (!req || req.status !== 'requested') return false;
      patch(id, { cancelRequest: { ...req, reason: input.reason, note: input.note?.trim() || undefined } });
      return true;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patch]
  );

  const withdrawCancel = useCallback(
    (id: string) => {
      if (!live.current[id]?.progress.cancelRequest) return;
      patch(id, { cancelRequest: undefined });
      // The work that was on hold carries on (the simulated garage picks up from the stage the job was at).
      resumeRef.current(id);
      notify({ icon: '↩️', title: 'ඉල්ලීම ඉවත් කළා', body: 'අවලංගු කිරීම නතර කළා — වැඩ දිගටම කරගෙන යයි.', tone: 'primary' });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patch]
  );

  const confirmCancel = useCallback(
    (id: string, input: { rating?: number }) => {
      const w = live.current[id];
      const req = w?.progress.cancelRequest;
      if (!w || !req || req.status !== 'quoted') return;
      const compensation = req.compensation ?? 0;
      patch(id, {
        cancelRequest: undefined,
        cancelled: { at: Date.now(), by: 'owner', reason: req.reason, note: req.note, rating: input.rating, compensation, workDone: req.workDone, feeNote: compensation ? `ගරාජයට වන්දි රු. ${compensation.toLocaleString('en-US')} ගෙවිය යුතුයි.` : 'ගාස්තුවක් නැත.' },
      });
      notify({ icon: '❌', title: 'රැකියාව අවලංගු කළා', body: `${w.garageName} ට වන්දිය රු. ${compensation.toLocaleString('en-US')} ගෙවන්න.`, tone: 'primary' });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patch]
  );

  /** Simulated: extra work talked over face to face is recorded as agreed, and the work carries on. */
  const agreeExtraHere = useCallback(
    (id: string, x: ExtraWorkRequest) => {
      patch(id, { extras: [{ ...x, decision: agreedInPerson(x.lines, Date.now()) }] });
      notify(partTask(x.lines) ?? { icon: '🤝', title: 'ගරාජයේදී එකඟ වූ අමතර වැඩ සටහන් කළා', body: 'කේතය දීමට පෙර බිල්පතේ ඒවා පරීක්ෂා කරන්න.', tone: 'primary' });
      carryOnRef.current(id);
    },
    [notify, patch]
  );

  /** Simulated garage: repair, then hand over with a report and the bill. */
  const repairThenHandover = useCallback(
    (id: string) => {
      later(() => {
        const w = live.current[id];
        if (!w || w.progress.stage !== 'repairing' || pendingExtra(w.progress) || pendingRecon(w.progress)) return;
        // Simulated garage: any other new job gets an extra part and work found, once.
        if (w.id !== SEED_WORKSHOP_ID && !w.progress.extras?.length && !w.progress.dispute) {
          const found = simulatedExtra(w);
          if (w.progress.stays) {
            agreeExtraHere(id, found);
            return;
          }
          patch(id, { extras: [found] });
          notify({ icon: '➕', title: `${w.garageName}: අමතර කොටස් / වැඩ`, body: 'චැට් එකේ ඇති කාඩ්පතෙන් අනුමත කරන්න.', tone: 'primary' });
          return;
        }
        // Simulated garage: on the seeded brake job it finds the discs scored, once.
        if (w.id === SEED_WORKSHOP_ID && !w.progress.extras?.length && !w.progress.dispute) {
          const extra: ExtraWorkRequest = {
            id: `x-${id}`,
            reason: 'පෑඩ් ගලවද්දී ඉදිරිපස බ්‍රේක් ඩිස්ක් දෙකම ගැඹුරට කැපී ඇති බව පෙනුණා. අලුත් පෑඩ් ඉක්මනින් ගෙවී යයි.',
            photos: [SAMPLE_UPLOAD_PHOTOS[0]],
            lines: [
              // The garage can't fetch the discs itself: the owner buys them in OnMart, from shops it recommends.
              { id: `x-${id}-l1`, kind: 'part', name: 'Brake disc', qty: 2, partType: 'OEM', source: 'owner', photos: [WORN_DISC], neededBy: Date.now() + 6 * 3_600_000, partNo: '43512-20180', recommendedShopIds: ['ps1', 'ps3'], price: 0, priceKind: 'unknown', linkId: 'disc', linkName: 'බ්‍රේක් ඩිස්ක් මාරු කිරීම' },
              { id: `x-${id}-l2`, kind: 'labour', name: 'Disc fitting', qty: 1, price: 1500, linkId: 'disc', linkName: 'බ්‍රේක් ඩිස්ක් මාරු කිරීම' },
            ],
            sentAt: Date.now(),
          };
          if (w.progress.stays) {
            agreeExtraHere(id, extra);
            return;
          }
          patch(id, { extras: [extra] });
          notify({ icon: '➕', title: `${w.garageName}: අමතර වැඩක් හමු විය`, body: 'ඔබ අනුමත කරන තුරු ඔවුන් එය කරන්නේ හෝ කොටස් ගෙන්වන්නේ නැත.', tone: 'primary' });
          return;
        }
        // Parts the owner buys themselves (OnMart): the garage waits for the shop-verified purchase.
        if (ownerPartsPending(w.progress, Object.keys(w.partChecks ?? {}).filter((l) => w.partChecks![l].state === 'right')).length) return;
        // A part the owner added is still waiting for the garage's yes or no: the bill is not made yet.
        if (w.addedParts?.length) return;
        const lines = approvedLines(w.progress);
        patch(id, {
          stage: 'readyForHandover',
          handover: {
            checklist: [...lines.map((l) => l.name), ...STANDARD_HANDOVER_CHECKS].map((label) => ({ label, done: true })),
            beforePhotos: w.progress.checkInPhotos,
            afterPhotos: [SAMPLE_UPLOAD_PHOTOS[2]],
            oldPartsKept: lines.some((l) => l.kind === 'part'),
            bill: workshopBill(w.agreedPrice, w.progress),
            readyAt: Date.now(),
            service: isServiceCategory(w.categoryId) ? simulatedService(w) : undefined,
          },
        });
        notify({ icon: '🔑', title: `${w.garageName}: භාරදීමට සූදානම්`, body: 'වාහනය පරීක්ෂා කර, හරි නම් ඔබගේ කේතය පෙන්වන්න.', tone: 'success' });
        // The garage sends the bill a few seconds later; the owner's code can be made only after they open it.
        later(() => {
          const cur = live.current[id];
          if (!cur || cur.progress.stage !== 'readyForHandover' || cur.progress.billSharedAt) return;
          patch(id, { billSharedAt: Date.now() });
          notify({ icon: '📄', title: `${cur.garageName} බිල්පත එවා`, body: 'බිල්පත විවෘත කරන්න — එවිට ඔබගේ QR කේතය සාදයි.', tone: 'primary' });
        }, 4000);
      }, REPAIR_MS);
    },
    [agreeExtraHere, later, notify, patch]
  );
  carryOnRef.current = repairThenHandover;

  const diagnose = useCallback(
    (id: string) => {
      later(() => {
        const w = live.current[id];
        // No report before the owner has confirmed that the garage has the vehicle.
        if (!w || w.progress.stage !== 'diagnosing' || !w.receiptConfirmed) return;
        const report = simulatedDiagnosis(w);
        if (w.progress.stays) {
          // Simulated: the technician explains the report face to face, and the garage records what was agreed.
          patch(id, { stage: 'repairing', diagnosis: report, decision: agreedInPerson(report.lines, Date.now()) });
          notify({ icon: '🤝', title: `${w.garageName}: ගරාජයේදී එකඟ වූ වැඩ සටහන් කළා`, body: 'කේතය දීමට පෙර බිල්පතේ ඒවා පරීක්ෂා කරන්න.', tone: 'primary' });
          repairThenHandover(id);
          return;
        }
        patch(id, { stage: 'awaitingApproval', diagnosis: report });
        notify({ icon: '🔍', title: `${w.garageName}: පරීක්ෂා වාර්තාව`, body: 'ඔබ අනුමත කරන කොටස් / වැඩ පමණක් කෙරේ.', tone: 'primary' });
      }, DIAGNOSE_MS);
    },
    [later, notify, patch, repairThenHandover]
  );

  // The latest switch to staying, per job: an older timer must not settle anything after the owner has left and come back.
  const staySince = useRef<Record<string, number>>({});

  /** Simulated: whatever was waiting is talked over face to face, and the garage records what was agreed. */
  const settleHere = useCallback(
    (id: string) => {
      const since = Date.now();
      staySince.current[id] = since;
      later(() => {
        const w = live.current[id];
        if (!w || staySince.current[id] !== since || !w.progress.stays || w.progress.cancelRequest || w.progress.cancelled) return;
        const p = w.progress;
        const extra = pendingExtra(p);
        const recon = pendingRecon(p);
        if (p.stage === 'awaitingApproval' && p.diagnosis) patch(id, { stage: 'repairing', decision: agreedInPerson(p.diagnosis.lines, Date.now()) });
        else if (p.stage === 'repairing' && (extra || recon))
          patch(id, {
            extras: p.extras?.map((x) => (x.id === extra?.id ? { ...x, decision: agreedInPerson(x.lines, Date.now()) } : x)),
            // The simulated talk keeps Genuine: no part or price changes without a stated yes.
            recon: p.recon?.map((r) => (r.id === recon?.id ? { ...r, status: 'declined' as const, decidedAt: Date.now() } : r)),
          });
        else return;
        notify({ icon: '🤝', title: `${w.garageName}: ගරාජයේදී එකඟ වූ දේ සටහන් කළා`, body: 'කේතය දීමට පෙර බිල්පත පරීක්ෂා කරන්න.', tone: 'primary' });
        repairThenHandover(id);
      }, IN_PERSON_MS);
    },
    [later, notify, patch, repairThenHandover]
  );

  const disputePart = useCallback(
    (id: string, lineId: string, disputed: boolean) => {
      const w = live.current[id];
      if (!w || w.partsBought?.[lineId]) return;
      const rest = { ...(w.partDisputes ?? {}) };
      if (!disputed) {
        delete rest[lineId];
        patchJob(id, { partDisputes: rest });
        return;
      }
      const at = Date.now();
      patchJob(id, { partDisputes: { ...rest, [lineId]: { at } } });
      notify({ icon: '✋', title: 'ගරාජයට දැනුම් දුන්නා', body: 'ඔවුන් පිළිතුරු දෙන තුරු මෙම කොටස නවතා ඇත. කිසිවක් මිලදී ගැනීම හෝ අය කිරීම නැත.', tone: 'primary' });
      // Simulated garage: it takes the part off the job, with the fitting charged for it (extra work whose only part this was goes whole).
      later(() => {
        const cur = live.current[id];
        if (!cur || cur.partDisputes?.[lineId]?.at !== at) return;
        const without = (d: OwnerDecision | undefined, drop: string[]) =>
          d ? { ...d, approvedLineIds: d.approvedLineIds.filter((l) => !drop.includes(l)), declinedLineIds: [...new Set([...d.declinedLineIds, ...drop])] } : d;
        const extras = cur.progress.extras?.map((x) => {
          if (!x.lines.some((l) => l.id === lineId)) return x;
          const onlyPart = x.lines.filter((l) => l.kind === 'part').length === 1;
          return { ...x, decision: without(x.decision, onlyPart ? x.lines.map((l) => l.id) : [lineId]) };
        });
        const decision = cur.progress.diagnosis?.lines.some((l) => l.id === lineId) ? without(cur.progress.decision, [lineId]) : cur.progress.decision;
        const left = { ...(cur.partDisputes ?? {}) };
        delete left[lineId];
        patch(id, { extras, decision });
        patchJob(id, { partDisputes: left });
        notify({ icon: '✅', title: `${cur.garageName}: කොටස ඉවත් කළා`, body: 'එම කොටස සහ එය සවි කිරීමේ ගාස්තුව බිල්පතෙන් ඉවත් කළා.', tone: 'success' });
        repairThenHandover(id);
      }, PART_DISPUTE_REPLY_MS);
    },
    [later, notify, patch, patchJob, repairThenHandover]
  );

  const addPart = useCallback(
    (id: string, input: { name: string; qty: number; photos?: string[] }) => {
      const w = live.current[id];
      if (!w || w.progress.cancelled || w.progress.cancelRequest) return;
      const partId = `ap-${id}-${Date.now()}`;
      patchJob(id, { addedParts: [...(w.addedParts ?? []), { id: partId, name: input.name, qty: input.qty, photos: input.photos, at: Date.now() }] });
      notify({ icon: '✍️', title: 'ගරාජයට තහවුරු කිරීමට යැව්වා', body: `${input.name} ×${input.qty}`, tone: 'primary' });
      // Simulated garage: it confirms the part, which then counts as agreed in person.
      later(() => {
        const cur = live.current[id];
        const part = cur?.addedParts?.find((a) => a.id === partId);
        if (!cur || !part || cur.progress.cancelled || cur.progress.stage === 'closed' || cur.progress.stage === 'declined') return;
        const type = cur.partType ?? 'OEM';
        const line: DiagnosisLine = { id: part.id, kind: 'part', name: part.name, qty: part.qty, partType: type, source: 'owner', photos: part.photos, price: partMarketPrice(part.name, type) * part.qty };
        patch(id, { extras: [...(cur.progress.extras ?? []), { id: `ax-${part.id}`, reason: 'ඔබ දැනුම් දුන් කොටස ගරාජය තහවුරු කළා', lines: [line], sentAt: Date.now(), decision: agreedInPerson([line], Date.now()) }] });
        patchJob(id, { addedParts: cur.addedParts!.filter((a) => a.id !== partId) });
        notify({ icon: '✅', title: `${cur.garageName}: කොටස තහවුරු කළා`, body: `${part.name} ×${part.qty}`, tone: 'success' });
        repairThenHandover(id);
      }, ADDED_PART_CONFIRM_MS);
    },
    [later, notify, patch, patchJob, repairThenHandover]
  );

  const setStays = useCallback(
    (id: string, stays: boolean) => {
      const w = live.current[id];
      if (!w || !!w.progress.stays === stays || w.progress.cancelled || w.receiptDispute || !['booked', 'received', 'diagnosing', 'awaitingApproval', 'repairing'].includes(w.progress.stage)) return;
      patch(id, { stays });
      // Anything waiting for an answer is no longer asked in the app while the owner stays (the garage settles it face to face); leaving again brings it back.
      if (stays) settleHere(id);
      const inspecting = w.progress.stage === 'diagnosing' && !w.progress.diagnosis;
      if (stays && w.progress.receivedAt && !w.receiptConfirmed) {
        patchJob(id, { receiptConfirmed: true });
        if (inspecting) later(() => diagnose(id), 0);
      }
      // Leaving during the inspection: the owner now needs to know when the report is due.
      if (!stays && inspecting && w.receiptConfirmed && !w.inspection) {
        const at = Date.now();
        patchJob(id, { inspection: { startedAt: at, etaAt: at + 3 * HOUR, updates: [{ at, kind: 'started' }] } });
      }
      notify(
        stays
          ? { icon: '🪑', title: 'ඔබ ගරාජයේ සිටින බව දැනුම් දුන්නා', body: 'මෙතැන් සිට අලුත් වැඩ ගැන කාර්මිකයා ඔබ සමඟ එතනම කතා කරයි.', tone: 'primary' }
          : { icon: '🚶', title: 'ඔබ ගරාජයෙන් යන බව දැනුම් දුන්නා', body: 'මෙතැන් සිට අලුත් වැඩ සඳහා app එකෙන් ඔබගේ අනුමැතිය ඉල්ලයි.', tone: 'primary' }
      );
    },
    [diagnose, later, notify, patch, patchJob, settleHere]
  );

  resumeRef.current = (id: string) => {
    const w = live.current[id];
    if (!w || w.progress.cancelRequest || w.progress.cancelled) return;
    const st = w.progress.stage;
    if (st === 'booked') {
      later(() => {
        const cur = live.current[id];
        if (!cur || cur.progress.stage !== 'booked' || cur.progress.cancelRequest) return;
        patch(id, { stage: 'diagnosing', receivedAt: Date.now(), checkInPhotos: SAMPLE_UPLOAD_PHOTOS.slice(1) });
        patchJob(id, { technician: technicianFor(cur.garageName) });
        if (cur.progress.stays) {
          patchJob(id, { receiptConfirmed: true });
          later(() => diagnose(id), 0);
        }
      }, RECEIVE_MS);
    } else if (st === 'diagnosing') diagnose(id);
    else if (st === 'awaitingApproval' && w.progress.stays) settleHere(id);
    else if (st === 'repairing') repairThenHandover(id);
  };

  /** Set below, where confirming the handover starts the inspection. */
  const confirmRef = useRef<(id: string, ok: boolean) => void>(() => {});

  const startWorkshop = useCallback(
    (start: WorkshopStart) => {
      if (live.current[start.id]) return;
      const { protectedJob, stays, sosFees, ...rest } = start;
      const w: OwnerWorkshop = { ...rest, warrantyMonths: start.warrantyMonths ?? DEFAULT_WARRANTY_MONTHS, progress: { ...newWorkshopProgress(), protected: protectedJob, stays: !!stays, sosFees }, ...(sosFees ? { receiptConfirmed: true } : {}) };
      setWorkshops((prev) => ({ ...prev, [w.id]: w }));
      // The garage receives the vehicle at the booked time.
      later(() => {
        if (stageOf(w.id) !== 'booked') return;
        // From an SOS: the vehicle was photographed and handed over at the breakdown, so nothing is asked again; the garage starts to check it.
        if (sosFees) {
          patch(w.id, { stage: 'diagnosing', receivedAt: Date.now() });
          patchJob(w.id, { technician: sosFees.technician ?? technicianFor(w.garageName) });
          notify({ icon: '🚗', title: `${w.garageName}: වාහනය ගරාජයට ආවා`, body: 'ගරාජය පරීක්ෂා කර මිල එවයි.', tone: 'primary' });
          later(() => confirmRef.current(w.id, true), 300);
          return;
        }
        patch(w.id, { stage: 'diagnosing', receivedAt: Date.now(), checkInPhotos: SAMPLE_UPLOAD_PHOTOS.slice(1) });
        patchJob(w.id, { technician: technicianFor(w.garageName) });
        // An owner who is there has nothing to confirm: they can see the garage has the vehicle.
        const here = !!live.current[w.id]?.progress.stays;
        if (here) {
          patchJob(w.id, { receiptConfirmed: true });
          later(() => diagnose(w.id), 0);
        }
        notify({ icon: '🚗', title: `${w.garageName}: වාහනය ලැබුණා`, body: here ? 'තත්ත්වයේ ඡායාරූප ගත්තා. වැඩ සහ මිල ගැන කාර්මිකයා සමඟ කතා කරන්න.' : w.doorstep ? 'ගරාජය ඔබ වෙතින් වාහනය භාර ගත්තා. තහවුරු කරන්න.' : 'තත්ත්වයේ ඡායාරූප ගත්තා. භාර දුන් බව තහවුරු කරන්න.', tone: 'primary' });
      // (For trying the whole process: the simulated garage does not wait hours for the booked time, only a few seconds.)
      }, Math.min(Math.max(0, w.scheduledAt - Date.now()), 6000) + RECEIVE_MS);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [diagnose, later, notify, patch, patchJob]
  );

  // The garage has said it received the vehicle: until the owner confirms that first, none of what the garage sends after it can be answered.
  const receiptPending = useCallback(
    (id: string) => {
      const w = live.current[id];
      const pending = !!w && !!w.progress.receivedAt && !w.receiptConfirmed && w.progress.stage !== 'closed' && w.progress.stage !== 'declined';
      if (pending) notify({ icon: '🔒', title: 'මුලින් වාහනය භාර දුන් බව තහවුරු කරන්න', body: `${w!.garageName} ඔබගේ වාහනය ලැබුණා කියා දන්වා ඇත. එය තහවුරු කළ පසුවයි ඉතිරි දේට පිළිතුරු දිය හැක්කේ.`, tone: 'danger' });
      return pending;
    },
    [notify]
  );

  const approveDiagnosis = useCallback(
    (id: string, approvedLineIds: string[]) => {
      const w = live.current[id];
      if (!w?.progress.diagnosis || w.progress.stage !== 'awaitingApproval' || receiptPending(id)) return;
      const declinedLineIds = w.progress.diagnosis.lines.map((l) => l.id).filter((x) => !approvedLineIds.includes(x));
      patch(id, { stage: 'repairing', decision: { approvedLineIds, declinedLineIds, decidedAt: Date.now() } });
      notify({ icon: '✅', title: 'අනුමැතිය යැව්වා', body: `${w.garageName} අලුත්වැඩියාව අරඹයි${approvedLineIds.length ? ' — අවශ්‍ය කොටස් දැන් ඇණවුම් කරයි' : ''}.`, tone: 'success' });
      // Simulated garage: the owner asked for Genuine and the shops have none → ask for Recon.
      const genuine = w.progress.diagnosis.lines.find((l) => approvedLineIds.includes(l.id) && l.kind === 'part' && l.source === 'order' && l.partType === 'Genuine');
      if (w.partType === 'Genuine' && genuine)
        later(() => {
          const cur = live.current[id];
          if (cur?.progress.stage !== 'repairing' || cur.progress.recon?.length || cur.progress.stays) return;
          const ask: ReconRequest = {
            id: `rc-${id}`,
            lineIds: [genuine.id],
            partNames: [genuine.name],
            genuinePrice: genuine.price,
            reconPrice: partMarketPrice(genuine.name, 'Recon') * genuine.qty,
            // The simulated garage states both warranties.
            genuineWarrantyMonths: 6,
            reconWarrantyMonths: 2,
            askedAt: Date.now(),
            status: 'pending',
          };
          patch(id, { recon: [ask] });
          notify({ icon: '📲', title: `${cur.garageName}: Genuine නොමැත`, body: `${genuine.name} — Recon යෙදීමට ඔබගේ අවසරය ඉල්ලයි.`, tone: 'primary' });
        }, RECON_ASK_MS);
      repairThenHandover(id);
    },
    [later, notify, patch, repairThenHandover]
  );

  const decideRecon = useCallback(
    (id: string, reconId: string, approve: boolean) => {
      const w = live.current[id];
      const r = w?.progress.recon?.find((x) => x.id === reconId);
      if (!w || !r || r.status !== 'pending') return;
      const recon = w.progress.recon!.map((x) => (x.id === reconId ? { ...x, status: approve ? ('approved' as const) : ('declined' as const), decidedAt: Date.now() } : x));
      // Approved: the line becomes Recon at the Recon price, so the bill drops.
      const swap = (lines: DiagnosisLine[]) => lines.map((l) => (approve && r.lineIds.includes(l.id) ? { ...l, partType: 'Recon' as const, price: r.reconPrice } : l));
      patch(id, {
        recon,
        diagnosis: w.progress.diagnosis ? { ...w.progress.diagnosis, lines: swap(w.progress.diagnosis.lines) } : undefined,
        extras: w.progress.extras?.map((x) => ({ ...x, lines: swap(x.lines) })),
      });
      notify(
        approve
          ? { icon: '✅', title: 'Recon අනුමත කළා', body: `රු. ${(r.genuinePrice - r.reconPrice).toLocaleString()} ක් අඩු වේ · ${w.garageName} අලුත්වැඩියාව කරගෙන යයි.`, tone: 'success' }
          : { icon: '⏳', title: 'Genuine බලාපොරොත්තුවෙන්', body: `${w.garageName} Genuine සොයා ගනී — අමතර දිනයක් ගත විය හැක.`, tone: 'primary' }
      );
      repairThenHandover(id);
    },
    [notify, patch, repairThenHandover]
  );

  const claimGuarantee = useCallback(
    (id: string, reason: string, amount: number, photos?: string[]) => {
      const w = live.current[id];
      if (!w || claimBlockers(eligibilityOf(w.progress, Date.now())).length || w.progress.guaranteeClaim) return;
      const claim: GuaranteeClaim = { id: `gc-${id}`, jobRef: w.receiptNo ?? id, reason, amount, photos, raisedAt: Date.now(), status: 'submitted' };
      patch(id, { guaranteeClaim: claim });
      notify({ icon: '🛡️', title: 'Guarantee ඉල්ලීම යැව්වා', body: `${w.garageName} ට පිළිතුරු දීමට අවස්ථාව ලැබේ; පසුව OnGarage කණ්ඩායම තීරණය කරයි.`, tone: 'primary' });
      // Simulated: the garage responds first, then the OnGarage team decides (admin app).
      later(() => {
        const c = live.current[id]?.progress.guaranteeClaim;
        if (c?.status !== 'submitted') return;
        patch(id, { guaranteeClaim: { ...c, status: 'garageResponded', garageResponse: 'අපි පරීක්ෂා කළා — අපට එය නොමිලේ නිවැරදි කළ නොහැකි කොටසක ගැටලුවක්. OnGarage තීරණයට එකඟයි.' } });
        notify({ icon: '💬', title: `${w.garageName} පිළිතුරු දුන්නා`, body: 'OnGarage කණ්ඩායම දැන් සලකා බලයි.', tone: 'primary' });
        later(() => {
          const c2 = live.current[id]?.progress.guaranteeClaim;
          if (c2?.status !== 'garageResponded') return;
          const split = claimSplit(amount);
          patch(id, { guaranteeClaim: { ...c2, status: 'approved', split: { garagePays: split.garagePays, guaranteePays: split.guaranteePays } } });
          notify({ icon: '✅', title: 'Guarantee ඉල්ලීම අනුමතයි', body: `OnGarage රු. ${split.guaranteePays.toLocaleString()} · ගරාජය රු. ${split.garagePays.toLocaleString()} ගෙවයි.`, tone: 'success' });
        }, CLAIM_REPLY_MS);
      }, CLAIM_REPLY_MS - 1000);
    },
    [later, notify, patch]
  );

  const rateJob = useCallback(
    (id: string, input: RatingInput) => {
      const w = live.current[id];
      if (!w || w.progress.stage !== 'closed' || w.review) return;
      const rating = overallFrom(input.dimensions);
      const review: GarageReview = {
        id: `rv-${id}`,
        customer: 'Akila Drishan',
        rating,
        dimensions: input.dimensions,
        technician: w.technician && input.technician ? { name: w.technician, rating: input.technician } : undefined,
        text: input.text,
        at: Date.now(),
      };
      patchJob(id, { review });
      notify({ icon: '⭐', title: 'ශ්‍රේණිගත කිරීමට ස්තූතියි', body: `${w.garageName} · ★${rating}`, tone: 'success' });
      // Simulated garage: a public reply under the review.
      later(() => {
        const cur = live.current[id]?.review;
        if (!cur || cur.reply) return;
        const text = rating >= 4 ? 'ස්තූතියි! ඔබව නැවත පිළිගැනීමට සතුටුයි.' : 'සමාවෙන්න — ඔබගේ අදහස සලකා බලා අපි වැඩිදියුණු කරනවා. කරුණාකර අපිව අමතන්න.';
        patchJob(id, { review: { ...cur, reply: { text, at: Date.now() } } });
        notify({ icon: '💬', title: `${w.garageName} පිළිතුරු දුන්නා`, body: text, tone: 'primary' });
      }, REVIEW_REPLY_MS);
    },
    [later, notify, patchJob]
  );

  const demoRejected = useRef(false);

  /** Simulated garage: it receives a bought part and checks it. The owner has nothing to confirm; a real garage app records this itself. */
  const garageReceivesPart = useCallback(
    (id: string, lineId: string) => {
      const w = live.current[id];
      if (!w?.partsBought?.[lineId] || w.partChecks?.[lineId]) return;
      const at = Date.now();
      patchJob(id, { partChecks: { ...(w.partChecks ?? {}), [lineId]: { state: 'checking', at } } });
      // Simulated garage: the part is wrong only when its kind is not the one the job asked for.
      later(() => {
        const cur = live.current[id];
        if (!cur || cur.partChecks?.[lineId]?.at !== at) return;
        const line = linesOwnerBuys(cur.progress).find((l) => l.id === lineId);
        const got = cur.partsBought?.[lineId]?.partType;
        const otherKind = !!line?.partType && line.partType !== 'GarageChoice' && !!got && got !== line.partType;
        // DEMONSTRATION ONLY: the first Brake disc handed in is turned down, so the return and ask-again steps can be tried. A real garage decides this.
        const demoReject = line?.name === 'Brake disc' && !demoRejected.current;
        if (demoReject) demoRejected.current = true;
        const wrong = otherKind || demoReject;
        const reason = otherKind ? `ඉල්ලුවේ ${line!.partType} · ලැබුණේ ${got}` : demoReject ? 'ප්‍රමාණය ගැළපෙන්නේ නැත (නිරූපණයකි)' : undefined;
        patchJob(id, { partChecks: { ...cur.partChecks, [lineId]: { state: wrong ? 'wrong' : 'right', at, reason } } });
        notify(
          wrong
            ? { icon: '⚠️', title: `${cur.garageName}: වැරදි කොටසක්`, body: `${line!.name} · ${reason}`, tone: 'danger' }
            : { icon: '✅', title: `${cur.garageName}: නිවැරදි කොටස ලැබුණා`, body: line?.name ?? '', tone: 'success' }
        );
        if (!wrong) repairThenHandover(id);
      }, PART_CHECK_MS);
    },
    [later, notify, patchJob, repairThenHandover]
  );

  const markPartBought = useCallback(
    (id: string, lineId: string, info: { shopName: string; amount: number; partType?: PartType; atGarage?: boolean }) => {
      const w = live.current[id];
      if (!w) return;
      patchJob(id, { partsBought: { ...(w.partsBought ?? {}), [lineId]: { ...info, at: Date.now() } } });
      notify({ icon: '✅', title: 'කොටස මිලදී ගත්තා', body: info.atGarage ? `කොටස ${w.garageName} වෙත ලැබුණා — ඔවුන් එය නිවැරදිදැයි පරීක්ෂා කරයි.` : `එය ${w.garageName} වෙත ගෙන යන්න — ලැබුණු බව ඔවුන් තහවුරු කර නිවැරදිදැයි පරීක්ෂා කරයි.`, tone: 'success' });
      // Delivered to the garage: it has it already. Otherwise the owner brings it, which the demo lets take a little while.
      later(() => garageReceivesPart(id, lineId), info.atGarage ? 500 : PART_BRING_MS);
      repairThenHandover(id);
    },
    [later, notify, patchJob, repairThenHandover, garageReceivesPart]
  );

  const unmarkPartBought = useCallback(
    (id: string, lineId: string) => {
      const w = live.current[id];
      if (!w) return;
      const bought = { ...(w.partsBought ?? {}) };
      const checks = { ...(w.partChecks ?? {}) };
      delete bought[lineId];
      delete checks[lineId];
      patchJob(id, { partsBought: bought, partChecks: checks });
    },
    [patchJob]
  );

  const decideExtra = useCallback(
    (id: string, extraId: string, approvedLineIds: string[]) => {
      const w = live.current[id];
      const x = w?.progress.extras?.find((e) => e.id === extraId);
      if (!w || !x || x.decision || receiptPending(id)) return;
      const decision = { approvedLineIds, declinedLineIds: x.lines.map((l) => l.id).filter((l) => !approvedLineIds.includes(l)), decidedAt: Date.now() };
      patch(id, { extras: w.progress.extras!.map((e) => (e.id === extraId ? { ...e, decision } : e)) });
      notify({
        icon: '✅',
        title: approvedLineIds.length ? 'අමතර වැඩ අනුමත කළා' : 'අමතර වැඩ එපා කිව්වා',
        body: approvedLineIds.length
          ? x.lines.some((l) => approvedLineIds.includes(l.id) && l.kind === 'part' && l.source === 'owner')
            ? `${w.garageName}: කොටස් ඔබ OnMart හි මිලදී ගත යුතුයි — එතෙක් භාරදීම නතර වේ.`
            : `${w.garageName} එය කර අවසන් කරයි.`
          : `${w.garageName} එකඟ වූ වැඩ පමණක් අවසන් කරයි.`,
        tone: 'success',
      });
      repairThenHandover(id);
    },
    [notify, patch, repairThenHandover]
  );

  const declineDiagnosis = useCallback(
    (id: string) => {
      const w = live.current[id];
      if (!w || w.progress.stage !== 'awaitingApproval' || receiptPending(id)) return;
      patch(id, { stage: 'declined', closedAt: Date.now() });
      notify({ icon: '↩️', title: 'රැකියාව අවලංගු කළා', body: `${w.progress.sosFees ? 'SOS ගාස්තු' : 'පරීක්ෂා ගාස්තුව'} රු. ${stopFee(w.progress).toLocaleString('en-US')} පමණක් ගෙවිය යුතුයි.`, tone: 'primary' });
    },
    [notify, patch]
  );

  const openBill = useCallback(
    (id: string) => {
      const w = live.current[id];
      if (!w || !w.progress.billSharedAt || w.progress.billOpenedAt) return;
      patch(id, { billOpenedAt: Date.now() });
      // Opening the bill also counts as confirming that the vehicle was handed over.
      if (!w.receiptConfirmed) patchJob(id, { receiptConfirmed: true });
    },
    [patch, patchJob]
  );

  /** Simulated garage: writes down the full payment of a job from an SOS, then rates the customer. */
  const recordSosPayment = useCallback(
    (id: string) => {
      const w = live.current[id];
      if (!w || w.progress.stage !== 'closed' || w.progress.payment) return;
      const total = w.progress.handover?.bill.total ?? w.agreedPrice;
      patch(id, { payment: makePayment(total, total, { now: Date.now() }) });
      notify({ icon: '💰', title: `${w.garageName}: ගෙවීම ලැබුණා`, body: `රු. ${total.toLocaleString('en-US')} සම්පූර්ණයි.`, tone: 'success' });
      later(() => {
        const cur = live.current[id];
        if (!cur || !canRateCustomer(cur.progress)) return;
        patch(id, { customerRating: { id: `cr-${id}`, jobId: id, garage: cur.garageName, stars: 5, tags: ['paidOnTime', 'polite'], at: Date.now() } });
      }, 9000);
    },
    [later, notify, patch]
  );
  const recordRef = useRef(recordSosPayment);
  recordRef.current = recordSosPayment;

  const sayPaid = useCallback(
    (id: string) => {
      const w = live.current[id];
      if (!w || w.progress.stage !== 'closed' || w.progress.payment || w.saidPaidAt) return;
      patchJob(id, { saidPaidAt: Date.now() });
      later(() => recordRef.current(id), 5000);
    },
    [later, patchJob]
  );

  const showCloseCode = useCallback(
    (id: string) => {
      if (receiptPending(id)) return;
      if (!live.current[id]?.progress.billOpenedAt) return;
      later(() => {
        const w = live.current[id];
        if (!w || w.progress.stage !== 'readyForHandover') return;
        const now = Date.now();
        patchJob(id, { receiptNo: receiptNo(now, w.progress.closeCode) });
        // Simulated garage: records what it received. Most jobs are paid in full; the seeded brake job is paid in part (the rest promised for tomorrow).
        const bill = w.progress.handover?.bill.total ?? w.agreedPrice;
        const payment = id === SEED_WORKSHOP_ID ? makePayment(bill, Math.round((bill * 0.6) / 100) * 100, { promisedAt: promiseAt(1, now), now }) : makePayment(bill, bill, { now });
        // From an SOS: the owner pays after giving the code, on the job's page; the garage records it when they say so (or by itself later).
        if (w.progress.sosFees) later(() => recordRef.current(id), SOS_RECORD_MS);
        // Simulated garage: rates the customer a little later, by how they paid.
        else later(() => {
          const cur = live.current[id];
          if (!cur || !canRateCustomer(cur.progress)) return;
          const full = cur.progress.payment?.status === 'paid';
          patch(id, { customerRating: { id: `cr-${id}`, jobId: id, garage: cur.garageName, stars: full ? 5 : 3, tags: full ? ['paidOnTime', 'polite'] : ['paidLate'], at: Date.now() } });
          notify({ icon: '⭐', title: `${cur.garageName} ඔබව ශ්‍රේණිගත කළා`, body: full ? '★5 · කාලයට ගෙවුවා' : '★3 · ප්‍රමාදව ගෙවුවා — ඉතිරිය ගෙවා වාර්තාව යහපත් කරගන්න.', tone: full ? 'success' : 'primary' });
        }, 9000);
        patch(id, {
          payment: w.progress.sosFees ? undefined : payment,
          stage: 'closed',
          closedAt: now,
          warrantyUntil: warrantyEnd(now, w.warrantyMonths),
          dispute: w.progress.dispute ? { ...w.progress.dispute, status: 'resolved' } : undefined,
        });
        flyTo('done');
        notify({ icon: '🎉', title: 'රැකියාව අවසන්', body: `${w.garageName} ඔබගේ කේතය තහවුරු කළා · මාස ${w.warrantyMonths} වගකීම ආරම්භ විය.`, tone: 'success' });
      }, SCAN_MS);
    },
    [later, notify, patch, patchJob]
  );

  const confirmReceived = useCallback(
    (id: string, ok: boolean) => {
      const w = live.current[id];
      if (!w) return;
      // The inspection starts here (once): the garage states when the report is expected, and the report cannot come before this.
      const starts = ok && !w.inspection && !w.progress.diagnosis && (w.progress.stage === 'diagnosing' || w.progress.stage === 'received');
      const at = Date.now();
      patchJob(id, {
        receiptConfirmed: ok,
        receiptDispute: ok ? undefined : w.receiptDispute,
        ...(starts ? { inspection: { startedAt: at, etaAt: at + 3 * HOUR, updates: [{ at, kind: 'started' as const }] } } : {}),
      });
      if (!starts) return;
      later(() => {
        const cur = live.current[id];
        if (cur?.inspection?.startedAt === at && cur.progress.stage === 'diagnosing') patchJob(id, { inspection: { ...cur.inspection, updates: [...cur.inspection.updates, { at: Date.now(), kind: 'moreTests' }] } });
      }, INSPECTION_UPDATE_MS);
      // The timer waits for the confirmation to be stored.
      later(() => diagnose(id), 0);
    },
    [diagnose, later, patchJob]
  );

  confirmRef.current = confirmReceived;

  const escalateReceipt = useCallback(
    (id: string) => {
      const w = live.current[id];
      if (!w?.receiptDispute || w.receiptDispute.status === 'onGarage') return;
      patchJob(id, { receiptDispute: { ...w.receiptDispute, status: 'onGarage' } });
      notify({ icon: '⚖️', title: 'OnGarage වෙත යොමු කළා', body: `${w.garageName} · වාහනය භාර දීම පිළිබඳ ගැටලුව`, tone: 'primary' });
    },
    [notify, patchJob]
  );

  const disputeReceipt = useCallback(
    (id: string, reason: ReceiptDisputeReason) => {
      const w = live.current[id];
      if (!w || w.receiptDispute) return;
      const at = Date.now();
      patchJob(id, { receiptConfirmed: false, receiptDispute: { reason, at, respondBy: at + RECEIPT_REPLY_WITHIN_MS, status: 'waiting' } });
      notify({ icon: '📨', title: 'ගරාජයට දැනුම් දුන්නා', body: `${w.garageName} පරීක්ෂා කර පිළිතුරු දෙයි. එතෙක් රැකියාව නවතා ඇත.`, tone: 'primary' });
      const still = () => {
        const cur = live.current[id];
        return cur?.receiptDispute?.at === at && cur.receiptDispute.status === 'waiting' && !cur.progress.cancelled ? cur : null;
      };
      // Simulated garage. "Not handed over yet": it was the garage's mistake, so the job goes back to booked. "On the way": by then it has the vehicle, and sends photos.
      later(() => {
        const cur = still();
        if (!cur) return;
        if (reason === 'notYet') {
          patch(id, { stage: 'booked', receivedAt: undefined, checkInPhotos: undefined, diagnosis: undefined });
          patchJob(id, { receiptConfirmed: undefined, receiptDispute: undefined, inspection: undefined });
          notify({ icon: '↩️', title: `${cur.garageName}: අපගේ වැරැද්දකි`, body: 'ඔබගේ වාහනය ලැබී නැත. රැකියාව නැවත වෙන් කළ තත්ත්වයට පත් විය.', tone: 'primary' });
          // (For trying the whole process: the vehicle "arrives" again a while later.)
          later(() => resumeRef.current(id), 30000);
        } else {
          patchJob(id, { receiptDispute: { ...cur.receiptDispute!, status: 'garageHasIt', photos: cur.progress.checkInPhotos ?? SAMPLE_UPLOAD_PHOTOS.slice(1) } });
          notify({ icon: '📷', title: `${cur.garageName}: වාහනය අප ළඟ ඇත`, body: 'ඡායාරූප බලා තහවුරු කරන්න.', tone: 'primary' });
        }
      }, 8000);
      later(() => {
        if (still()) escalateReceipt(id);
      }, RECEIPT_REPLY_WITHIN_MS);
    },
    [escalateReceipt, later, notify, patch, patchJob]
  );

  const cancelDisputedReceipt = useCallback(
    (id: string) => {
      const w = live.current[id];
      if (!w?.receiptDispute) return;
      patch(id, { cancelRequest: undefined, cancelled: { at: Date.now(), by: 'owner', reason: 'වාහනය භාර දී නැත', compensation: 0, feeNote: 'ගාස්තුවක් නැත — වාහනය භාර දීම තහවුරු වී නොතිබුණි.' } });
      patchJob(id, { receiptDispute: undefined });
      notify({ icon: '❌', title: 'රැකියාව අවලංගු කළා', body: `${w.garageName} · ගාස්තුවක් නැත`, tone: 'primary' });
    },
    [notify, patch, patchJob]
  );

  const acknowledgeClosed = useCallback(
    (id: string) => setWorkshops((prev) => (prev[id]?.progress.stage === 'closed' && !prev[id].acknowledged ? { ...prev, [id]: { ...prev[id], acknowledged: true } } : prev)),
    []
  );

  const reportProblem = useCallback(
    (id: string, topic: DisputeTopic, text: string, photos?: string[]) => {
      const w = live.current[id];
      if (!w || w.progress.stage !== 'readyForHandover') return;
      const dispute: Dispute = { id: `dp-${id}-${Date.now()}`, topic, text, photos, raisedAt: Date.now(), status: 'open' };
      patch(id, { stage: 'disputed', dispute });
      notify({ icon: '📨', title: 'ගැටලුව ගරාජයට යැව්වා', body: 'ඔවුන් නැවත පරීක්ෂා කර හදයි. විසඳුණේ නැත්නම් OnGarage වෙත යොමු කරන්න.', tone: 'primary' });
      // Simulated garage: takes it back for rework, then hands over again.
      later(() => {
        const cur = live.current[id];
        if (cur?.progress.stage !== 'disputed' || cur.progress.dispute?.status !== 'open') return;
        patch(id, { stage: 'repairing', dispute: { ...cur.progress.dispute, status: 'rework' } });
        notify({ icon: '🔧', title: `${cur.garageName} නැවත හදමින්`, body: `“${text.slice(0, 60)}”`, tone: 'primary' });
        repairThenHandover(id);
      }, REWORK_MS);
    },
    [later, notify, patch, repairThenHandover]
  );

  const escalate = useCallback(
    (id: string) => {
      const w = live.current[id];
      const d = w?.progress.dispute;
      if (!w || !d || d.status === 'resolved' || d.status === 'escalated') return;
      patch(id, { stage: 'disputed', dispute: { ...d, status: 'escalated' } });
      notify({ icon: '⚖️', title: 'OnGarage වෙත යොමු කළා', body: 'අපගේ කණ්ඩායම පැය 24ක් ඇතුළත ඔබ දෙපාර්ශ්වයම අමතයි.', tone: 'primary' });
    },
    [notify, patch]
  );

  const claimWarranty = useCallback(
    (id: string, text: string, photos?: string[], voiceNotes?: VoiceNote[]) => {
      const w = live.current[id];
      const p = w?.progress;
      if (!w || !p || p.stage !== 'closed' || !p.warrantyUntil || p.warrantyUntil < Date.now() || p.warrantyClaim?.status === 'open') return;
      patch(id, { warrantyClaim: { id: `wc-${id}-${Date.now()}`, text, photos, voiceNotes, raisedAt: Date.now(), status: 'open' } });
      notify({ icon: '🛡️', title: 'ඉල්ලීම යැව්වා', body: `${w.garageName} පැය 24ක් ඇතුළත පිළිතුරු දෙනු ඇත.`, tone: 'primary' });
      later(() => {
        const claim = live.current[id]?.progress.warrantyClaim;
        if (claim?.status !== 'open') return;
        patch(id, { warrantyClaim: { ...claim, status: 'accepted' } });
        notify({ icon: '✅', title: `${w.garageName} වගකීම පිළිගත්තා`, body: 'නොමිලේ නැවත හදයි — පහසු වේලාවක වාහනය ගෙන එන්න.', tone: 'success' });
      }, CLAIM_REPLY_MS);
    },
    [later, notify, patch]
  );

  return (
    <WorkshopContext.Provider value={{ workshops, disputePart, addPart, setStays, openBill, startWorkshop, approveDiagnosis, decideExtra, decideRecon, claimGuarantee, rateJob, declineDiagnosis, collectStopped, changeDiagnosisDecision, changeExtraDecision, changeReconDecision, confirmPayment, claimPayment, reschedulePayment, replyToCustomerRating, disputeCustomerRating, requestFit, requestCancel, editCancelRequest, withdrawCancel, confirmCancel, showCloseCode, sayPaid, acknowledgeClosed, confirmReceived, disputeReceipt, escalateReceipt, cancelDisputedReceipt, reportProblem, escalate, claimWarranty, markPartBought, unmarkPartBought }}>
      {children}
    </WorkshopContext.Provider>
  );
};

export const useWorkshops = () => {
  const ctx = useContext(WorkshopContext);
  if (!ctx) throw new Error('useWorkshops must be used inside WorkshopProvider');
  return ctx;
};
