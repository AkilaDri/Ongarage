import type { DiagnosisLine, ExtraWorkRequest, LateLine, WorkshopProgress, WorkshopStage } from '../types';
import { makeCloseCode } from './closeCode';

// The workshop job flow every app follows: the garage (or its technician) receives the
// vehicle, diagnoses it, the owner approves what gets done, the repair happens (parts
// only after approval), and the owner closes the job with their QR / 6-digit code.

/** The steps a workshop job shows as progress (disputes sit at handover, declines end it). */
export const WORKSHOP_STEPS: { stage: WorkshopStage; label: string }[] = [
  { stage: 'booked', label: 'වෙන් කළා' },
  { stage: 'received', label: 'වාහනය ලැබුණා' },
  { stage: 'diagnosing', label: 'පරීක්ෂාව' },
  { stage: 'awaitingApproval', label: 'අයිතිකරුගේ අනුමැතිය' },
  { stage: 'repairing', label: 'අලුත්වැඩියාව' },
  { stage: 'readyForHandover', label: 'භාරදීමට සූදානම්' },
  { stage: 'closed', label: 'අවසන්' },
];
export const WORKSHOP_STEP_LABELS = WORKSHOP_STEPS.map((s) => s.label);

export const workshopStepIndex = (stage: WorkshopStage) => {
  if (stage === 'disputed') return WORKSHOP_STEPS.findIndex((s) => s.stage === 'readyForHandover');
  if (stage === 'declined') return WORKSHOP_STEPS.length - 1;
  return WORKSHOP_STEPS.findIndex((s) => s.stage === stage);
};

/** An owner who stays with the vehicle sees fewer steps: the inspection and the approvals happen face to face. */
export const STAYING_STEPS: { stage: WorkshopStage; label: string }[] = WORKSHOP_STEPS.filter((s) => s.stage !== 'diagnosing' && s.stage !== 'awaitingApproval');

export const stayingStepIndex = (stage: WorkshopStage) => {
  if (stage === 'diagnosing' || stage === 'awaitingApproval') return STAYING_STEPS.findIndex((s) => s.stage === 'received');
  if (stage === 'disputed') return STAYING_STEPS.findIndex((s) => s.stage === 'readyForHandover');
  if (stage === 'declined') return STAYING_STEPS.length - 1;
  return STAYING_STEPS.findIndex((s) => s.stage === stage);
};

/** A decision the garage records for what the owner agreed to face to face: every line named in it. */
export const agreedInPerson = (lines: DiagnosisLine[], now: number) => ({ approvedLineIds: lines.map((l) => l.id), declinedLineIds: [] as string[], decidedAt: now, via: 'inPerson' as const });

/** What was added by face-to-face agreement, for the owner to check on the bill before giving the code. */
export const inPersonLines = (p: WorkshopProgress): DiagnosisLine[] => [
  ...(p.diagnosis && p.decision?.via === 'inPerson' ? p.diagnosis.lines.filter((l) => p.decision!.approvedLineIds.includes(l.id)) : []),
  ...(p.extras ?? []).flatMap((x) => (x.decision?.via === 'inPerson' ? x.lines.filter((l) => x.decision!.approvedLineIds.includes(l.id)) : [])),
];

/** One line describing where the job is, for cards and headers. */
export const WORKSHOP_STAGE_TEXT: Record<WorkshopStage, string> = {
  booked: 'වෙන් කළ වේලාව බලාපොරොත්තුවෙන්',
  received: 'වාහනය ලැබුණා — පරීක්ෂාව ඉදිරියේ',
  diagnosing: 'වාහනය පරීක්ෂා කරමින්',
  awaitingApproval: 'පරීක්ෂා වාර්තාව අයිතිකරුගේ අනුමැතියට',
  repairing: 'අලුත්වැඩියා කරමින්',
  readyForHandover: 'භාරදීමට සූදානම් — අයිතිකරුගේ කේතය අවශ්‍යයි',
  closed: 'අවසන් — වගකීම ක්‍රියාත්මකයි',
  declined: 'අයිතිකරු රැකියාව අවලංගු කළා',
  disputed: 'අයිතිකරු ගැටලුවක් වාර්තා කළා',
};

/**
 * Charged only when the owner cancels after the diagnosis (the garage still spent time
 * inspecting). Shown to owners before they book.
 */
export const INSPECTION_FEE = 1500;

/** The SOS fees on this job's bill (0 on every other job). A tow the owner paid to someone else is not among them. */
export const sosFeesTotal = (p?: Pick<WorkshopProgress, 'sosFees'>): number => (p?.sosFees ? p.sosFees.callout + p.sosFees.ownTow : 0);

/** What the owner owes when they say no to the repair: the SOS fees on a job from an SOS (the call-out already paid for the look), else the inspection fee. */
export const stopFee = (p?: Pick<WorkshopProgress, 'sosFees'>): number => (p?.sosFees ? sosFeesTotal(p) : INSPECTION_FEE);

/** The five steps of a garage job that came from an SOS: on the way, check, price, repair, bill. 5 = finished. */
export const sosJobStep = (stage: WorkshopStage): number =>
  ({ booked: 0, received: 1, diagnosing: 1, awaitingApproval: 2, repairing: 3, readyForHandover: 4, disputed: 4, declined: 4, closed: 5 })[stage];

/** Default warranty on direct bookings (bids carry their own). */
export const DEFAULT_WARRANTY_MONTHS = 3;

/** The garage has 24 hours to answer a warranty claim ("the same fault came back"). */
export const WARRANTY_REPLY_MS = 24 * 60 * 60 * 1000;

/** When the garage's answer to a warranty claim is due. */
export const warrantyReplyDue = (claim: { raisedAt: number }) => claim.raisedAt + WARRANTY_REPLY_MS;

/**
 * The OnGarage Guarantee is offered only after the garage has had its say: the garage said no or sent it on, or it did not answer within 24 hours.
 * Only on a protected job, and only once (a Guarantee claim already made ends the offer).
 */
export const guaranteeOffered = (p: Pick<WorkshopProgress, 'protected' | 'warrantyClaim' | 'guaranteeClaim'>, now: number): boolean => {
  const c = p.warrantyClaim;
  if (!p.protected || p.guaranteeClaim || !c) return false;
  return c.status === 'rejected' || c.status === 'escalated' || (c.status === 'open' && now >= warrantyReplyDue(c));
};

/** Every-job handover checks, on top of one check per approved line. */
export const STANDARD_HANDOVER_CHECKS = ['පරීක්ෂණ ධාවනය කළා', 'වාහනය පිරිසිදු කර භාරදීමට සූදානම්'];

export const newWorkshopProgress = (): WorkshopProgress => ({ stage: 'booked', closeCode: makeCloseCode() });

export const linesTotal = (lines: DiagnosisLine[]) => lines.reduce((s, l) => s + l.price, 0);

/** Lines the owner approved, from the diagnosis and any extra-work requests. */
export const approvedLines = (p: WorkshopProgress): DiagnosisLine[] => {
  const fromDiagnosis = p.diagnosis && p.decision ? p.diagnosis.lines.filter((l) => p.decision!.approvedLineIds.includes(l.id)) : [];
  const fromExtras = (p.extras ?? []).flatMap((x) => (x.decision ? x.lines.filter((l) => x.decision!.approvedLineIds.includes(l.id)) : []));
  return [...fromDiagnosis, ...fromExtras];
};

/** Parts the garage must order from a shop (approved, not in stock). */
export const linesToOrder = (p: WorkshopProgress) => approvedLines(p).filter((l) => l.kind === 'part' && l.source === 'order');

/**
 * Approved parts not yet covered by a parts request: what the garage should order now.
 * Parts come only after the owner approves (diagnosis or extra work), never before.
 */
export const partsStillToOrder = (p: WorkshopProgress, coveredLineIds: string[]) => linesToOrder(p).filter((l) => !coveredLineIds.includes(l.id));

/** Approved parts the owner buys themselves (through OnMart), not billed by the garage. */
export const linesOwnerBuys = (p: WorkshopProgress) => approvedLines(p).filter((l) => l.kind === 'part' && l.source === 'owner');

/**
 * Owner-bought parts without a verified purchase yet (the shop confirmed the code): handover
 * waits for these, like it waits for ordered parts that haven't arrived.
 */
export const ownerPartsPending = (p: WorkshopProgress, purchasedLineIds: string[]) => linesOwnerBuys(p).filter((l) => !purchasedLineIds.includes(l.id));

/** A Recon request the owner hasn't answered yet (handover waits for it). */
export const pendingRecon = (p: WorkshopProgress) => (p.recon ?? []).find((r) => r.status === 'pending');

/** Extra work sent mid-repair that the owner hasn't answered yet (handover waits for it). */
export const pendingExtra = (p: WorkshopProgress) => (p.extras ?? []).find((x) => !x.decision);

/**
 * Waiting for an owner who can't be reached is free for the garage: no fee, and the wait
 * never counts against its delay / trust numbers (see `ownerWaitMs`).
 */
export const OWNER_WAIT_FEE = 0;

/** Extra work the owner couldn't be reached about, so the job is on hold. */
export const ownerWaiting = (p: WorkshopProgress) => (p.extras ?? []).find((x) => !x.decision && x.waitingSince);

/** Time the job spent waiting for the owner (to leave out of delay measures). */
export const ownerWaitMs = (p: WorkshopProgress, now: number) =>
  (p.extras ?? []).reduce((s, x) => (x.waitingSince ? s + Math.max(0, (x.decision?.decidedAt ?? now) - x.waitingSince) : s), 0);

/**
 * The garage or technician records what the owner told them on the phone: the ticked lines
 * are approved, the rest declined. No code is needed, but the record says it came by phone
 * and the owner sees it in their app.
 */
export const decideExtraByPhone = (x: ExtraWorkRequest, approvedLineIds: string[], now: number): ExtraWorkRequest => ({
  ...x,
  decision: { approvedLineIds, declinedLineIds: x.lines.filter((l) => !approvedLineIds.includes(l.id)).map((l) => l.id), decidedAt: now, via: 'phone' },
});

/** The owner can't be reached: put the extra work aside (nothing approved, billed or ordered) so the agreed work can finish. */
export const deferExtra = (x: ExtraWorkRequest, now: number): ExtraWorkRequest => ({
  ...x,
  decision: { approvedLineIds: [], declinedLineIds: x.lines.map((l) => l.id), decidedAt: now, via: 'deferred' },
});

/**
 * The owner's bill: labour (the agreed price plus approved labour lines) and parts
 * (approved stock parts plus ordered parts — their real cost once received, else the
 * estimate), billed separately. On a job from an SOS the agreed price is only the SOS fees: they are kept apart (`fees`), never called labour.
 */
export const workshopBill = (agreedPrice: number, p: WorkshopProgress, orderedPartsCost?: number) => {
  const lines = approvedLines(p);
  const fees = sosFeesTotal(p);
  const labour = agreedPrice - fees + linesTotal(lines.filter((l) => l.kind === 'labour'));
  const stockParts = linesTotal(lines.filter((l) => l.kind === 'part' && l.source !== 'order' && l.source !== 'owner'));
  const orderParts = orderedPartsCost ?? linesTotal(lines.filter((l) => l.kind === 'part' && l.source === 'order'));
  // Parts the owner buys themselves are paid at the shop, not on the garage's bill (ownerParts is for display).
  const ownerParts = linesTotal(lines.filter((l) => l.kind === 'part' && l.source === 'owner'));
  return { labour, parts: stockParts + orderParts, total: labour + stockParts + orderParts + fees, ownerParts, ...(p.sosFees ? { fees } : {}) };
};

/** Same day `months` later, clamped to the month's last day (31 Jan + 3 → 30 Apr). */
export const warrantyEnd = (closedAt: number, months: number) => {
  const d = new Date(closedAt);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d.getTime();
};

/** How the owner agreed to something added at handover. */
export const LATE_VIA_LABEL: Record<LateLine['via'], string> = { phone: 'දුරකථනයෙන් එකඟ වුණා', inPerson: 'මුහුණට මුහුණ එකඟ වුණා', other: 'වෙනත් ආකාරයකට' };

/** The bill with the lines added at handover: labour and parts are billed separately, as everywhere else. */
export const billWithLate = (bill: { labour: number; parts: number; total: number; fees?: number }, late: LateLine[] = []) => {
  const labour = bill.labour + late.filter((l) => l.kind === 'labour').reduce((s, l) => s + l.price, 0);
  const parts = bill.parts + late.filter((l) => l.kind === 'part').reduce((s, l) => s + l.price, 0);
  return { labour, parts, total: labour + parts + (bill.fees ?? 0), ...(bill.fees !== undefined ? { fees: bill.fees } : {}) };
};
