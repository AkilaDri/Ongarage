import { flyTo } from '../utils/fly';
import { enqueueNotice, removeNotice } from '../utils/noticeQueue';
import { setOwnBusiness } from '../utils/ownShop';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadSosLive, saveSosLive, type SosDraft } from '../utils/sosLive';
import {
  breakdownInfo,
  sosPriceTotal,
  makeCloseCode,
  SOS_CONDITION_SIDES,
  sosJobCategory,
  sosTowOnBill,
  stopFee,
  type SosTow,
  type SosPrice,
  computeIntake,
  dayStart,
  FAIRNESS,
  fairnessFlags,
  firstDayWithRoom,
  isRisingGarage,
  planFor,
  PLANS,
  RISING_HEAD_START_MIN,
  valueGuarantee,
  computeTrustScore,
  currentLevel,
  effectiveLevel,
  entitlementsFor,
  LEVELS,
  categoryInfo,
  isServiceCategory,
  DEFAULT_WARRANTY_MONTHS,
  distanceKm,
  marketPrice,
  newWorkshopProgress,
  offsetCoordinate,
  warrantyEnd,
  workshopBill,
  makePayment,
  calloutFeeFor,
  type JobPayment,
  collectPayment,
  canRateCustomer,
  settleCustomerRating,
  summarizeCustomer,
  markPaymentMissed as markMissed,
  reschedulePayment,
  answerClaim,
  answerNewDate as answerNewDateOn,
  promiseAt,
  dayText,
  decideExtraByPhone,
  deferExtra,
  type DiagnosisReport,
  type IntakeStatus,
  type SubscriptionPlan,
  type SubscriptionPlanId,
  type Feature,
  type Level,
  type LevelStats,
  type TrustScore,
  type ExtraWorkRequest,
  type HandoverReport,
  type WorkshopProgress,
  claimSos,
  releaseSos,
  type SosClaims,
} from '@ongarage/shared';
import {
  BID_DECISION_MS,
  BOOKINGS,
  DIRECT_ARRIVAL_MS,
  DIRECT_POOL,
  DIRECT_RESPONSE_MIN,
  FEED_ARRIVAL_MS,
  FEED_POOL,
  GARAGE,
  RATING_HISTORY,
  TRUST_HISTORY,
  FAIRNESS_SEED,
  REVIEWS,
  SOS_ARRIVAL_MS,
  SOS_POOL,
  TEAM,
  CUSTOMER_HISTORY,
  INQUIRIES,
  arrivingInquiry,
} from '../constants/mockData';
import { formatDate } from '../utils/format';
import type { CustomerRating, CustomerRecord, CustomerTag } from '@ongarage/shared';
import type { GarageOffer, ServicePackage, Attendance, Booking, Customer, DirectRequest, GarageInquiry, Dispatch, DispatchStage, FeedJob, GarageProfile, JobDetails, MyBid, Notice, Review, SOSRequest, TeamMember } from '../types';

/** A notice that belongs to the SOS job on screen (`duringSos`) may show over it; any other waits until the job is put aside. */
export type GarageNotice = Notice & { duringSos?: boolean };

const MIN = 60 * 1000;
// Simulation only: a request nobody here answers ends elsewhere in the end (another garage takes it, or the owner cancels). The garage app itself sets no time limit.
const SOS_ELSEWHERE_MS = 10 * MIN;
// How long the line saying why a request left (with its undo after a decline) stays in the list.
const SOS_GONE_MS = 8000;
const MAX_PENDING_REQUESTS = 3;
const CUSTOMER_REPLY_MS = 3500;
// Simulated technician-app steps (compressed). DRIVE_MS matches the dispatch screen's trip.
const TECH_ACCEPT_MS = 3000;
const DRIVE_MS = 18000;
const TECH_STEP_MS = 2500;
/** The part the garage brought: it is part of the SOS bill (one the owner buys is paid to the shop). */

// Simulated owner answer to a technician's part request (see simulatePartAnswer).
const PART_ANSWER_MS = 6000;
/** SIMULATED: how long an ordered part takes to reach the technician. */
const PART_ARRIVE_MS = 12000;
// Simulated owner rating after the technician's QR scan (see simulateOwnerRating).
const OWNER_RATING_MS = 6000;
// The owner app's one-tap reasons for 4-5 stars (SOSFlowScreen GOOD_TAGS).
const OWNER_GOOD_TAGS = ['වේලාවට පැමිණියා', 'දක්ෂ සේවාව', 'මිල සාධාරණයි', 'කාරුණික හැසිරීම'];

const today = () => new Date().toDateString();
const HOUR = 60 * MIN;
/** An owner accepts a garage's other time only if it is within a day of what they asked for. */
const OWNER_ACCEPTS_WITHIN_MS = 24 * HOUR;
/** Two workshop bookings closer than this overlap. */
const BOOKING_SLOT_MS = 90 * MIN;

/** A booking this garage already has around that time, if any. */
export const scheduleClash = (bookings: Booking[], at: number) =>
  bookings.find((b) => b.status !== 'completed' && b.status !== 'cancelled' && Math.abs(b.scheduledAt - at) < BOOKING_SLOT_MS) ?? null;

const makeDirect = (i: number, garage: GarageProfile, now: number): DirectRequest => {
  const { address, km, bearing, requestedMinAgo, day, hour, ...seed } = DIRECT_POOL[i];
  const coords = offsetCoordinate(garage.coords, km, bearing);
  const preferred = new Date(now + day * 24 * HOUR);
  preferred.setHours(hour, 0, 0, 0);
  const requestedAt = now - requestedMinAgo * MIN;
  return {
    ...seed,
    id: `direct-${i}-${now}`,
    requestedAt,
    // A same-day slot that has already passed moves to tomorrow.
    preferredAt: preferred.getTime() > now ? preferred.getTime() : preferred.getTime() + 24 * HOUR,
    respondBy: requestedAt + DIRECT_RESPONSE_MIN * MIN,
    status: 'new',
    location: { address, coords },
    distanceKm: Number(distanceKm(garage.coords, coords).toFixed(1)),
  };
};

const bookingFrom = (job: JobDetails, source: Booking['source'], at: number, price: number, note?: string, warrantyMonths = DEFAULT_WARRANTY_MONTHS): Booking => {
  const cat = categoryInfo(job.categoryId);
  return {
    job,
    progress: newWorkshopProgress(),
    warrantyMonths,
    note: note || undefined,
    // A walk-in owner gets the garage's location and phone with the confirmation.
    locationSharedAt: job.doorstep ? undefined : Date.now(),
    id: `b-${job.id}`,
    source,
    // A routine service says which one it is (Oil Change, Full Service…).
    title: isServiceCategory(job.categoryId) && job.service ? `${cat.name} · ${job.service}` : cat.name,
    icon: cat.icon,
    customer: job.customer,
    vehicle: job.vehicle,
    address: job.location.address,
    coords: job.location.coords,
    doorstep: job.doorstep,
    scheduledAt: at,
    price,
    status: 'scheduled',
  };
};

const makeRequest = (i: number, garage: GarageProfile, at: number): SOSRequest => {
  const seed = SOS_POOL[i % SOS_POOL.length];
  const coords = offsetCoordinate(garage.coords, seed.km, seed.bearing);
  const km = Number(distanceKm(garage.coords, coords).toFixed(1));
  return {
    id: `sos-${at}-${i}`,
    customer: seed.customer,
    vehicle: seed.vehicle,
    breakdownId: seed.breakdownId,
    note: seed.note,
    voice: seed.voice,
    photos: seed.photos,
    location: { address: seed.address, coords },
    distanceKm: km,
    calloutFee: calloutFeeFor(km),
    requestedAt: at,
  };
};

// Two bids the owner did not pick (lost), so the "Rejected bids" chip has something to show.
// The garages that can win a job when this one loses (a simulation's stand-in for the other bids).
const RIVAL_GARAGES = [
  { name: 'Apex Motors & Hybrid Hub', factor: 0.92, warranty: 6, hours: 2 },
  { name: 'Speed Works Garage', factor: 0.95, warranty: 3, hours: 1 },
  { name: 'TOPCODE Tuning & Service', factor: 0.97, warranty: 12, hours: 3 },
];
const seedRejectedBids = (): MyBid[] =>
  [4, 6].map((i, k) => {
    const job = makeFeedJob(i, GARAGE, Date.now());
    const price = Math.round(marketPrice(job.categoryId) * 1.12);
    const rival = RIVAL_GARAGES[k];
    return { id: `rej-${i}`, jobId: job.id, job, price, warrantyMonths: 3, estHours: 2 + k, note: '', submittedAt: Date.now() - (k + 1) * 3600000, status: 'lost' as const, outcome: { garageName: rival.name, price: Math.round(price * rival.factor), warrantyMonths: rival.warranty, estHours: rival.hours } };
  });

const makeFeedJob = (i: number, garage: GarageProfile, now: number): FeedJob => {
  const { address, km, bearing, postedMinAgo, ...seed } = FEED_POOL[i];
  const coords = offsetCoordinate(garage.coords, km, bearing);
  return {
    ...seed,
    id: `job-${i}`,
    postedAt: now - postedMinAgo * MIN,
    location: { address, coords },
    distanceKm: Number(distanceKm(garage.coords, coords).toFixed(1)),
  };
};

/**
 * Review and quote are only "considering": nothing has been promised to the
 * customer, so the request can go back to the inbox. From the quote onwards the
 * garage has promised a crew, and the job holds one present mechanic.
 */
export const isCommitted = (d: Dispatch | null | undefined): boolean => !!d && !d.ownerCancelled && d.stage !== 'review' && d.stage !== 'quote' && d.stage !== 'done';

export const bidDeadline = (job: FeedJob) => job.postedAt + job.biddingHours * 60 * MIN;

/** A bid wins when it is at or under the category's typical market price. */
const bidWins = (job: FeedJob, price: number) => price <= marketPrice(job.categoryId) * 1.05;

/**
 * SOS capacity. A garage may hold as many committed SOS jobs as it has mechanics
 * present *today* (confirmed register) — never more, or it would take work another
 * garage could have done. Each committed job holds one present mechanic, even
 * before a specific person is assigned.
 */
export type Crew = {
  total: number;
  confirmed: boolean;
  presentIds: string[];
  /** Present but on a break right now; not available for a job. */
  breakIds: string[];
  onJobIds: string[];
  committedJobs: number;
  /** Present, not on a break, and not holding a committed job. */
  free: number;
};

// Attendance is not tracked in the app any more: every mechanic on the team counts as present and nobody is on a break.
const computeCrew = (team: TeamMember[], _attendance: Attendance, dispatches: Dispatch[]): Crew => {
  const confirmed = true;
  const presentIds = team.map((m) => m.id);
  const committed = dispatches.filter(isCommitted);
  const onJobIds = committed.map((d) => d.mechanicId).filter((id): id is string => !!id);
  const breakIds: string[] = [];
  return {
    total: team.length,
    confirmed,
    presentIds,
    breakIds,
    onJobIds,
    committedJobs: committed.length,
    free: Math.max(0, presentIds.length - breakIds.length - committed.length),
  };
};

const SOS_ON_KEY = 'og.garage.sosOn';
const OPEN_KEY = 'og.garage.open';
const SOS_PAUSED_KEY = 'og.garage.sosPaused';

/** Why a new SOS cannot be taken right now (null = it can). */
export const sosBlockReason = (sosOn: boolean, crew: Crew, solo: boolean): string | null => {
  if (!sosOn) return 'SOS නවතා ඇත — මුල් පිටුවේ SOS ස්විචය සක්‍රිය කරන්න';
  // One-person garage: the owner is the only one who can go, and is free unless already on an SOS job.
  if (solo) return crew.committedJobs ? 'ඔබ දැනට SOS රැකියාවක නිරතයි' : null;
  if (crew.free === 0) return crew.breakIds.length ? 'නිදහස් කාර්මිකයන් නැත (විවේකයේ / රැකියාවල)' : 'සියලු කාර්මිකයන් රැකියාවල';
  return null;
};

/** Why a request left the list: shown there for a few seconds. */
export type GoneRequest = { request: SOSRequest; reason: 'declined' | 'taken' | 'cancelled' };

type GarageState = {
  profile: GarageProfile;
  isOpen: boolean;
  /** Whether this garage takes SOS requests (separate from being open). */
  sosOn: boolean;
  team: TeamMember[];
  crew: Crew;
  /** null when a new SOS can be taken; otherwise a short reason to show. */
  sosBlocked: string | null;
  requests: SOSRequest[];
  /** The job currently open on screen (if any). */
  dispatch: Dispatch | null;
  /** Committed SOS jobs running in parallel. */
  activeJobs: Dispatch[];
  feed: FeedJob[];
  /** Owners who booked this garage directly; only this garage sees them. */
  directs: DirectRequest[];
  bids: MyBid[];
  bookings: Booking[];
  reviews: Review[];
  rating: { average: number; count: number };
  /** Trust score from the four rating dimensions and how jobs went (shared rules). */
  trust: TrustScore;
  levelStats: LevelStats;
  /** The level in effect (kept through the grace period after falling below it). */
  level: Level;
  /** The level the numbers support right now. */
  earnedLevel: Level;
  /** Days left to recover before the level drops (when below it). */
  graceDaysLeft?: number;
  /** Is a level feature switched on for this garage? */
  has: (f: Feature) => boolean;

  // Fair share and subscription (shared fairness rules)
  /** Why monitoring flagged this garage (empty = not flagged). */
  fairnessReasons: string[];
  /** When the daily limit starts (after the notice period). */
  limitFrom?: number;
  /** New work (value) on a day: limit, used, room. */
  intakeOn: (day: number) => IntakeStatus;
  /** A newer high-score garage sees new bid jobs first; others wait until this time. */
  headStartUntil: (job: FeedJob) => number | undefined;
  subscription: { plan: SubscriptionPlan; since: number } | null;
  /** The band the garage's app earnings put it in (the price it would pay). */
  recommendedPlan: SubscriptionPlan;
  subscribe: (plan: SubscriptionPlanId) => void;
  cancelSubscription: () => void;
  /** Won work this month and the value guarantee for the plan's fee. */
  monthWon: number;
  valueCheck: { target: number; met: boolean; credit: number } | null;
  notice: Notice | null;

  /** Opens a closed garage at once; an open one is asked about first. */
  toggleOpen: () => void;
  closing: boolean;
  cancelClose: () => void;
  closeGarage: (keepSos: boolean) => void;
  /** Returns the undo of this change. */
  setSosOn: (on: boolean) => () => void;
  toggleService: (categoryId: string) => void;
  setCoverage: (km: number) => void;
  /** The vehicle kinds this garage takes for SOS (chip ids); empty = every vehicle. */
  setSosVehicles: (ids: string[]) => void;
  /** Turns on or off selling parts in OnMart (the garage becomes a Garage · Parts business, or a repair-only garage again). */
  setSellsParts: (on: boolean) => void;
  setGaragePhoto: (uri: string) => void;
  setHourlyRate: (rate: number) => void;

  addMember: (member: Omit<TeamMember, 'id'>, presentToday: boolean) => void;
  removeMember: (id: string) => boolean;
  confirmAttendance: (presentIds: string[]) => void;
  setPresent: (id: string, present: boolean) => boolean;
  /** Lunch or a short errand: the mechanic stays present but can't be dispatched. */
  setOnBreak: (id: string, onBreak: boolean) => boolean;

  declineRequest: (id: string) => void;
  /** Requests that have just left the list, with why. */
  goneRequests: GoneRequest[];
  undoDecline: (id: string) => void;
  openDispatch: (requestId: string) => void;
  resumeDispatch: (id: string) => void;
  /** Leave the open job: done → closed, committed → minimised, considering → back to the inbox. */
  leaveDispatch: () => void;
  setStage: (stage: DispatchStage) => void;
  /** Send the roadside price after inspecting (again for a change); the owner answers. */
  sendSosEstimate: (price: SosPrice) => void;
  withdrawSosPrice: () => void;
  assignCrew: (mechanicId: string, vanId: string) => void;
  /** Solo garage (no technicians): the owner takes the open SOS himself on his own vehicle. */
  assignOwnSelf: () => void;
  /** False for a one-person garage (chosen on Home, or no technicians): the SOS assign step is skipped. */
  hasTeam: boolean;
  /** The garage said on Home that it is one person: SOS then never asks for a technician. */
  setOwnerOnly: (on: boolean) => void;
  /** Set the final repair charge after inspection (needed=false: call-out fee only). */
  setRepair: (amount: number, needed: boolean) => void;
  completeRepair: () => void;
  /** After arriving and checking: the garage cannot do this job. The owner pays the call-out fee only and is told why. */
  cannotDoJob: (reason: string) => void;
  backToRepair: () => void;
  /** After arriving: ask the owner to let the vehicle come to the garage, by this means. */
  sendSosMove: (tow: SosTow) => void;
  withdrawSosMove: () => void;
  /** The tow truck is here (or the technician is about to drive): take the condition photos. */
  startMovePhotos: () => void;
  setMovePhoto: (side: number, uri: string) => void;
  /** All sides photographed: the owner gives the code, and the vehicle is handed over. */
  sendMovePhotos: () => void;
  confirmQrScan: () => void;
  /** Drop the open job entirely (declined at review, or finished). */
  closeDispatch: () => void;
  /** Close an owner-cancelled SOS job: the call-out fee is booked as earned. */
  acknowledgeOwnerCancel: (received?: number) => void;
  dropAccepted: (reason: string) => void;
  /** The technician asked for a repair charge above the quote. */
  /** The job just closed with the owner's code and its payment has not been recorded: the prompt for it is open. */
  payPromptId: string | null;
  /** What the customer actually paid for a closed job: full, or a balance with a promised date (the customer confirms it). */
  recordPayment: (id: string, input: { received: number; promisedAt?: number; note?: string }) => boolean;
  correctPayment: (id: string, input: { received: number; promisedAt?: number; note?: string }) => boolean;
  dismissPayPrompt: () => void;
  /** Customers' inquiries (from this garage's card in the owner app): each is a chat the garage answers. */
  inquiries: GarageInquiry[];
  /** What other garages have found about a customer: their payment records and the ratings garages gave (the badge on a job card). */
  customerRecord: (customer: Customer) => CustomerRecord;
  /** Rate the customer after a closed job (one per job): stars, fixed reasons and a short note. */
  rateCustomer: (id: string, input: { stars: number; tags: CustomerTag[]; note?: string }) => boolean;
  /** A payment on a balance arrived (all or part); the rest, if any, is promised for `nextAt`. */
  collectPayment: (id: string, amount: number, nextAt?: number) => void;
  /** The promised payment did not arrive: the customer is told and names a new day. */
  markPaymentMissed: (id: string) => void;
  /** The customer says they paid: confirm (it is received) or deny it. */
  answerPaymentClaim: (id: string, ok: boolean) => void;
  /** The garage accepts or refuses a late customer's new payment date (a refusal may carry a short reason). */
  answerPaymentNewDate: (id: string, ok: boolean, reason?: string) => void;
  approveRepairPrice: (approved: boolean) => void;
  /** The same for any SOS job, not only the open one: the urgent bar answers it from every screen. */
  approveRepairPriceFor: (id: string, approved: boolean) => void;
  /** The technician asks the owner to approve a part during an SOS repair (one request at a time per dispatch). */
  /** Stop following the technician app and record the steps here. */
  takeOverDispatch: () => void;
  /** What was typed but not sent for a job (a price, a way to move the vehicle): kept when the screen or the app closes. */
  sosDraft: (id: string) => SosDraft | undefined;
  keepSosDraft: (id: string, draft: SosDraft) => void;

  placeBid: (job: FeedJob, bid: Pick<MyBid, 'price' | 'travelFee' | 'warrantyMonths' | 'estHours' | 'note'>) => void;
  withdrawBid: (bidId: string) => void;

  /** Accept a direct booking at the owner's slot, or offer another time (the owner then decides). */
  answerDirect: (id: string, reply: { at: number; estimate: number; note: string }) => void;
  declineDirect: (id: string, reason: string) => void;
  /** Average minutes from a request arriving to the garage's first answer (null until one is recorded). */
  responseMinutes: number | null;
  responseCount: number;

  /** Re-send the garage's location and phone to a walk-in customer. */
  shareLocation: (id: string) => void;

  // Workshop jobs (bid and direct bookings): see the shared WorkshopProgress.
  /** Vehicle received (or arrived at the owner's door), with condition photos. */
  /** A job from an SOS: its vehicle reached the garage. */
  arriveSosJob: (id: string) => void;
  /** A job from an SOS whose repair was refused: the bill is the SOS fees alone. */
  releaseSosJob: (id: string) => void;
  /** The page of a garage job from an SOS, opened from the end of the SOS. */
  sosJobId: string | null;
  setSosJobId: (id: string | null) => void;
  receiveVehicle: (id: string, photos: string[], details?: { mileageKm?: number; fuel?: 'E' | '1/4' | '1/2' | '3/4' | 'F'; stays: boolean }) => void;
  /** Send the diagnosis; the owner approves all, some or none of its lines. */
  sendDiagnosis: (id: string, report: DiagnosisReport) => void;
  /** Work found mid-repair: the owner approves it like the diagnosis; handover waits for the answer. */
  requestExtraWork: (id: string, extra: ExtraWorkRequest) => void;
  /** Change a report already sent (true when it could be changed: the owner has not answered it yet). */
  editDiagnosis: (id: string, report: DiagnosisReport) => boolean;
  editExtraWork: (id: string, extra: ExtraWorkRequest) => boolean;
  /** The owner asked to cancel the job: approve it and state the compensation for the work done so far (true when it was sent). */
  quoteCancel: (id: string, input: { compensation: number; workDone: string }) => boolean;
  /** Answer the owner's request to fit another part: accept it (the price goes as extra work) or decline it with a reason. */
  respondFit: (id: string, fitId: string, accept: boolean, declineReason?: string) => void;
  /** The garage confirms the part the customer brought (OnMart) was handed over with the vehicle. */
  confirmFitPart: (id: string, fitId: string) => void;
  /** Change the condition photos of a vehicle just received (true when it could be changed: the diagnosis has not been sent yet). */
  editCheckIn: (id: string, photos: string[]) => boolean;
  /** Add a detail (text and photos) to a job's card. */
  addJobUpdate: (id: string, text: string, photos?: string[]) => void;
  /** The owner told the garage / technician by phone which extra lines to do (no code; recorded as "by phone"). */
  approveExtraByPhone: (id: string, extraId: string, approvedLineIds: string[]) => void;
  /** The owner stays with the vehicle: the garage records the extra work agreed face to face (no app approval). */
  agreeExtraInPerson: (id: string, extraId: string, approvedLineIds: string[]) => void;
  /** The garage's answer to the owner's warranty claim: fix it free, refuse it, or pass it to OnGarage (the Guarantee). */
  answerWarrantyClaim: (id: string, answer: 'accepted' | 'rejected' | 'escalated') => void;
  /** The owner can't be reached: the job waits for them, free for the garage. */
  holdExtraForOwner: (id: string, extraId: string) => void;
  /** The owner can't be reached: put the extra work aside and finish the agreed work. */
  deferExtraWork: (id: string, extraId: string) => void;
  /** Go on with the agreed work without an inspection report (a quick job): the job moves to repairing and only the agreed price is billed. */
  skipDiagnosis: (id: string) => void;
  /** A report written after the work started that has nothing to approve (findings, photos): it goes to the owner as a message and the job goes on. */
  addWorkNote: (id: string, note: ExtraWorkRequest) => void;
  markReadyForHandover: (id: string, report: HandoverReport) => void;
  /** The owner reported a problem at handover: back to repairing. */
  startRework: (id: string) => void;
  /** The owner's QR / code checked out: close, start the warranty, book the money. */
  closeWorkshopJob: (id: string) => void;
  /** The final bill was sent to the customer: closing with the owner's code is allowed from now on. */
  markBillShared: (id: string) => void;
  assignTech: (id: string, memberId: string) => void;
  updateProfile: (patch: Partial<GarageProfile>) => void;
  /** The garage's published offers and packages (kept while the app is open; the owner app does not read them yet). */
  offers: GarageOffer[];
  packages: ServicePackage[];
  addOffer: (o: Omit<GarageOffer, 'id' | 'on'>) => void;
  addPackage: (p: Omit<ServicePackage, 'id' | 'on'>) => void;
  toggleOffer: (id: string, on: boolean) => void;
  togglePackage: (id: string, on: boolean) => void;
  removeOffer: (id: string) => void;
  removePackage: (id: string) => void;
  /** A walk-in or phone booking the garage records itself (no owner request): customer, vehicle, service, time and price. */
  addWalkIn: (input: { name: string; phone: string; plate: string; vehicleName: string; categoryId: string; at: number; price: number }) => void;

  replyReview: (id: string, text: string) => void;

  /** How many more notices are waiting behind the one on screen. */
  noticesWaiting: number;
  dismissNotice: (id: number) => void;
  /** Show a toast (used by the parts store). */
  notify: (n: Omit<GarageNotice, 'id'>) => void;
  /** Add received parts to a booking's separate parts bill. */
  addPartsCost: (bookingId: string, amount: number) => void;
};

const GarageContext = createContext<GarageState | null>(null);

export const GarageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<GarageProfile>(GARAGE);
  const [isOpen, setIsOpen] = useState(true);
  /** The "close the garage?" sheet is up. */
  const [closing, setClosing] = useState(false);
  /** Closing stopped SOS, so reopening starts it again. */
  const sosPaused = useRef(false);
  // Taking SOS is its own switch, apart from the workshop being open. Only the owner turns it, so it is remembered on the phone.
  const [sosOn, setSosOnState] = useState(true);
  useEffect(() => {
    // A closed garage stays closed when the app starts again, holidays included.
    Promise.all([AsyncStorage.getItem(SOS_ON_KEY), AsyncStorage.getItem(OPEN_KEY), AsyncStorage.getItem(SOS_PAUSED_KEY)])
      .then(([sos, open, paused]) => {
        if (sos === '0') setSosOnState(false);
        if (open === '0') setIsOpen(false);
        sosPaused.current = paused === '1';
      })
      .catch(() => undefined);
  }, []);
  const [team, setTeam] = useState<TeamMember[]>(TEAM);
  // Not confirmed for today until the owner says who came to work.
  const [attendance, setAttendance] = useState<Attendance>({ date: '', presentIds: [], breakIds: [] });
  const [requests, setRequests] = useState<SOSRequest[]>(() => {
    const now = Date.now();
    return [makeRequest(0, GARAGE, now - 40 * 1000), makeRequest(1, GARAGE, now - 95 * 1000)];
  });
  const [goneRequests, setGoneRequests] = useState<GoneRequest[]>([]);
  // Which garage holds each SOS request (first accept wins, final). Kept in a ref so two taps read the same record at once.
  const sosClaimsRef = useRef<SosClaims>({});
  const [dispatches, setDispatches] = useState<Dispatch[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [sosJobId, setSosJobId] = useState<string | null>(null);
  const [payPromptId, setPayPromptId] = useState<string | null>(null);
  const [feed, setFeed] = useState<FeedJob[]>(() => [0, 1, 2, 3, 5, 6].map((i) => makeFeedJob(i, GARAGE, Date.now())));
  const [inquiries, setInquiries] = useState<GarageInquiry[]>(INQUIRIES);
  const [directs, setDirects] = useState<DirectRequest[]>(() => [makeDirect(0, GARAGE, Date.now()), makeDirect(1, GARAGE, Date.now())]);
  const [bids, setBids] = useState<MyBid[]>(() => seedRejectedBids());
  // Minutes from a request arriving to the garage's first answer; seeded with a few earlier answers so the bar has history.
  const [answerMins, setAnswerMins] = useState<number[]>([4, 9, 6, 12, 7]);
  const logAnswer = useCallback((arrivedAt: number) => setAnswerMins((p) => [...p, Math.max(0, (Date.now() - arrivedAt) / 60000)].slice(-30)), []);
  const [bookings, setBookings] = useState<Booking[]>(BOOKINGS);
  const [reviews, setReviews] = useState<Review[]>(REVIEWS);
  const [notices, setNotices] = useState<GarageNotice[]>([]);

  // The provider sits at the app root, so these run to completion. Do not clear them in an effect
  // cleanup: a dev hot reload (Fast Refresh) re-runs effect cleanups without remounting, and a
  // cleared step (e.g. awaitingConfirm -> qr) would never be scheduled again.
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  const noticeId = useRef(0);
  const notify = useCallback((n: Omit<GarageNotice, 'id'>) => {
    const next = { ...n, id: ++noticeId.current };
    setNotices((q) => enqueueNotice(q, next));
  }, []);
  const visibleNotices = openId && dispatches.some((d) => d.id === openId) ? notices.filter((n) => n.duringSos) : notices;
  const notice = visibleNotices[0] ?? null;
  const dismissNotice = useCallback((id: number) => setNotices((q) => removeNotice(q, id)), []);

  const crew = useMemo(() => computeCrew(team, attendance, dispatches), [team, attendance, dispatches]);
  // Set from the garage type chosen on Home (HomeLayoutContext). With no technicians a garage is one-person either way.
  const [ownerOnly, setOwnerOnly] = useState(false);
  const solo = ownerOnly || team.length === 0;
  const sosBlocked = sosBlockReason(sosOn, crew, solo);

  // Latest values for timers, intervals and guards.
  const live = useRef({ profile, sosOn, feed, directs, bids, dispatches, openId, team, attendance, crew, solo, requests });
  live.current = { profile, sosOn, feed, directs, bids, dispatches, openId, team, attendance, crew, solo, requests };
  // Any day's room for new work (set below, once bookings and the plan are known).
  const intakeRef = useRef<(day: number) => IntakeStatus>(() => ({ limited: false, limit: Infinity, used: 0, remaining: Infinity, reached: false }));

  const findDispatch = (id: string | null) => (id ? live.current.dispatches.find((d) => d.id === id) : undefined);
  const patch = useCallback((id: string, change: Partial<Dispatch> | ((d: Dispatch) => Partial<Dispatch>)) => {
    setDispatches((prev) => prev.map((d) => (d.id === id ? { ...d, ...(typeof change === 'function' ? change(d) : change) } : d)));
  }, []);

  // Owners' SOS broadcasts keep arriving while SOS is on, but only from
  // inside its coverage radius; unanswered ones lapse.
  const poolIndex = useRef(2);
  useEffect(() => {
    if (!sosOn) return;
    const arrive = setInterval(() => {
      const { profile: p } = live.current;
      setRequests((prev) => {
        if (prev.length >= MAX_PENDING_REQUESTS) return prev;
        const next = makeRequest(poolIndex.current++, p, Date.now());
        if (next.distanceKm > p.coverageKm) return prev;
        notify({ icon: '🚨', duringSos: !live.current.solo, title: 'නව SOS ඉල්ලීමක්', body: `${breakdownInfo(next.breakdownId).label} · ${next.distanceKm} km`, tone: 'danger' });
        return [next, ...prev];
      });
    }, SOS_ARRIVAL_MS);
    return () => clearInterval(arrive);
  }, [sosOn, notify]);

  const showGone = useCallback((request: SOSRequest, reason: GoneRequest['reason']) => {
    const entry: GoneRequest = { request, reason };
    setGoneRequests((prev) => [...prev.filter((g) => g.request.id !== request.id), entry]);
    later(() => setGoneRequests((prev) => prev.filter((g) => g !== entry)), SOS_GONE_MS);
  }, [later]);

  // Stand-in for the other apps (see SOS_ELSEWHERE_MS): taken and cancelled turn about.
  const elsewhere = useRef(0);
  useEffect(() => {
    const sweep = setInterval(() => {
      const old = live.current.requests.find((r) => Date.now() - r.requestedAt > SOS_ELSEWHERE_MS);
      if (!old) return;
      setRequests((prev) => prev.filter((r) => r.id !== old.id));
      showGone(old, elsewhere.current++ % 2 ? 'cancelled' : 'taken');
    }, 5000);
    return () => clearInterval(sweep);
  }, [showGone]);

  // One more owner posts a job a little later, so the feed is visibly live.
  useEffect(() => {
    const t = setTimeout(() => {
      const job = makeFeedJob(4, live.current.profile, Date.now());
      job.postedAt = Date.now();
      // The arrival may only happen once (a hot reload or a changed notify must not post it twice).
      if (live.current.feed.some((j) => j.id === job.id)) return;
      setFeed((prev) => (prev.some((j) => j.id === job.id) ? prev : [job, ...prev]));
      if (live.current.profile.services.includes(job.categoryId)) {
        notify({ icon: '🔨', title: 'නව රැකියාවක් පළ විය', body: `${categoryInfo(job.categoryId).name} · ${job.distanceKm} km`, tone: 'primary' });
      }
    }, FEED_ARRIVAL_MS);
    return () => clearTimeout(t);
  }, [notify]);

  // A customer's inquiry arrives a little later (it opens as a chat in OnChat).
  useEffect(() => {
    const t = setTimeout(() => {
      const q = arrivingInquiry();
      setInquiries((prev) => (prev.some((x) => x.id === q.id) ? prev : [...prev, q]));
      notify({ icon: '❓', title: 'නව විමසීමක්', body: `${q.customer.name} · ${categoryInfo(q.categoryId).name}${q.service ? ` · ${q.service}` : ''}`, tone: 'primary' });
    }, 24000);
    return () => clearTimeout(t);
  }, [notify]);

  // A direct booking arrives a little later; unanswered ones lapse so the owner can go elsewhere.
  useEffect(() => {
    // Two arrive: a customer this garage has served before (a regular one) after a minute, another it has served three times (see EARLIER_JOBS) after two and a half.
    const timers = [
      [2, DIRECT_ARRIVAL_MS],
      [4, DIRECT_ARRIVAL_MS * 2.5],
    ].map(([index, at]) =>
      setTimeout(() => {
        const d = makeDirect(index, live.current.profile, Date.now());
        if (live.current.directs.some((x) => x.id === d.id)) return;
        setDirects((prev) => (prev.some((x) => x.id === d.id) ? prev : [d, ...prev]));
        notify({ icon: '📅', title: 'ඍජු වෙන්කිරීම් ඉල්ලීමක්', body: `${d.customer.name} ඔබව තෝරා ගත්තා · ${categoryInfo(d.categoryId).name}`, tone: 'primary' });
      }, at)
    );
    const sweep = setInterval(() => {
      const now = Date.now();
      const lapsed = live.current.directs.filter((d) => d.status === 'new' && d.respondBy <= now);
      if (!lapsed.length) return;
      setDirects((prev) => prev.filter((d) => !lapsed.some((l) => l.id === d.id)));
      notify({ icon: '⌛', title: 'ඍජු ඉල්ලීමක් කල් ඉකුත් විය', body: `${lapsed[0].customer.name} හට දැන් වෙනත් ගරාජයක් තෝරා ගත හැක.`, tone: 'danger' });
    }, 5000);
    return () => {
      timers.forEach(clearTimeout);
      clearInterval(sweep);
    };
  }, [notify]);

  // ---------- Profile ----------
  const keep = (key: string, on: boolean) => AsyncStorage.setItem(key, on ? '1' : '0').catch(() => undefined);
  const writeSos = useCallback((on: boolean) => {
    setSosOnState(on);
    keep(SOS_ON_KEY, on);
  }, []);
  const writePaused = useCallback((on: boolean) => {
    sosPaused.current = on;
    keep(SOS_PAUSED_KEY, on);
  }, []);
  // Closing is asked about first (CloseGarageSheet); opening is one tap and brings back the SOS that closing stopped.
  const toggleOpen = useCallback(() => {
    if (isOpen) {
      setClosing(true);
      return;
    }
    setIsOpen(true);
    keep(OPEN_KEY, true);
    const resume = sosPaused.current;
    if (resume) writeSos(true);
    writePaused(false);
    notify({ icon: '🟢', title: 'ගරාජය විවෘතයි', body: resume ? 'SOS නැවත ගනී.' : '', tone: 'success' });
  }, [isOpen, notify, writeSos, writePaused]);
  const cancelClose = useCallback(() => setClosing(false), []);
  const closeGarage = useCallback(
    (keepSos: boolean) => {
      const { sosOn: on } = live.current;
      setClosing(false);
      setIsOpen(false);
      keep(OPEN_KEY, false);
      if (!keepSos && on) {
        writeSos(false);
        writePaused(true);
      }
      notify({ icon: '⏸️', title: 'ගරාජය වසා ඇත', body: keepSos && on ? 'SOS තවම ගනී.' : 'SOS නවතා ඇත.', tone: 'primary' });
    },
    [notify, writeSos, writePaused]
  );
  const sosNotice = useCallback(
    (on: boolean) =>
      notify(
        on
          ? { icon: '🚨', title: 'SOS ගනී', body: `${live.current.profile.coverageKm} km ඇතුළත ඉල්ලීම් ලැබේ.`, tone: 'success' }
          : { icon: '⏸️', title: 'SOS නවතා ඇත', body: 'නව SOS ඉල්ලීම් නොලැබේ.', tone: 'primary' }
      ),
    [notify]
  );
  const setSosOn = useCallback(
    (on: boolean) => {
      const before = { on: live.current.sosOn, paused: sosPaused.current };
      writeSos(on);
      // The owner's own choice replaces whatever closing had paused.
      writePaused(false);
      sosNotice(on);
      // Undo puts back the pause from closing too, so a stray tap does not stop SOS coming back on reopening.
      return () => {
        writeSos(before.on);
        writePaused(before.paused);
        sosNotice(before.on);
      };
    },
    [sosNotice, writeSos, writePaused]
  );
  const toggleService = useCallback((id: string) => {
    setProfile((p) => ({ ...p, services: p.services.includes(id) ? p.services.filter((s) => s !== id) : [...p.services, id] }));
  }, []);
  const setCoverage = useCallback((km: number) => setProfile((p) => ({ ...p, coverageKm: km })), []);
  const updateProfile = useCallback((patch: Partial<GarageProfile>) => setProfile((p) => ({ ...p, ...patch })), []);
  const setSosVehicles = useCallback((ids: string[]) => setProfile((p) => ({ ...p, sosVehicleIds: ids })), []);
  const setSellsParts = useCallback((on: boolean) => setProfile((p) => ({ ...p, sellsParts: on })), []);
  const setGaragePhoto = useCallback((uri: string) => setProfile((p) => ({ ...p, photo: uri })), []);
  const setHourlyRate = useCallback((rate: number) => setProfile((p) => ({ ...p, hourlyRate: rate })), []);
  // The garage's own shop listing is left out of what it buys from in OnMart.
  useEffect(() => {
    setOwnBusiness({ id: profile.id, name: profile.name });
  }, [profile.id, profile.name]);

  // ---------- Team & attendance ----------
  const addMember = useCallback((member: Omit<TeamMember, 'id'>, presentToday: boolean) => {
    const id = `m-${Date.now()}`;
    setTeam((t) => [...t, { ...member, id }]);
    if (presentToday && live.current.crew.confirmed) setAttendance((a) => ({ ...a, presentIds: [...a.presentIds, id] }));
  }, []);

  const removeMember = useCallback(
    (id: string) => {
      const { crew: c, team: t } = live.current;
      if (c.onJobIds.includes(id)) {
        notify({ icon: '⛔', title: 'ඉවත් කළ නොහැක', body: 'මෙම කාර්මිකයා දැනට SOS රැකියාවක සිටී.', tone: 'danger' });
        return false;
      }
      // Removing a present mechanic must not leave fewer present than promised jobs.
      if (c.presentIds.includes(id) && !c.breakIds.includes(id) && c.presentIds.length - c.breakIds.length - 1 < c.committedJobs) {
        notify({ icon: '⛔', title: 'ඉවත් කළ නොහැක', body: 'පොරොන්දු වූ SOS රැකියා සඳහා කාර්මිකයන් ප්‍රමාණවත් නොවේ.', tone: 'danger' });
        return false;
      }
      setTeam(t.filter((m) => m.id !== id));
      setAttendance((a) => ({ ...a, presentIds: a.presentIds.filter((p) => p !== id), breakIds: a.breakIds.filter((p) => p !== id) }));
      return true;
    },
    [notify]
  );

  const confirmAttendance = useCallback(
    (presentIds: string[]) => {
      // Mechanics out on a job are at work by definition.
      const ids = Array.from(new Set([...presentIds, ...live.current.crew.onJobIds]));
      setAttendance({ date: today(), presentIds: ids, breakIds: [] });
      notify({ icon: '👨‍🔧', title: 'අද පැමිණීම තහවුරු කළා', body: `කාර්මිකයන් ${ids.length} දෙනෙකු පැමිණ ඇත — SOS ධාරිතාව ${ids.length}.`, tone: 'success' });
    },
    [notify]
  );

  const setPresent = useCallback(
    (id: string, present: boolean) => {
      const { crew: c } = live.current;
      if (!present) {
        if (c.onJobIds.includes(id)) {
          notify({ icon: '⛔', title: 'වෙනස් කළ නොහැක', body: 'මෙම කාර්මිකයා දැනට SOS රැකියාවක සිටී.', tone: 'danger' });
          return false;
        }
        if (!c.breakIds.includes(id) && c.presentIds.length - c.breakIds.length - 1 < c.committedJobs) {
          notify({ icon: '⛔', title: 'වෙනස් කළ නොහැක', body: 'පොරොන්දු වූ SOS රැකියා සඳහා කාර්මිකයන් ප්‍රමාණවත් නොවේ.', tone: 'danger' });
          return false;
        }
      }
      setAttendance((a) => {
        const base = a.date === today() ? a.presentIds : [];
        const breaks = a.date === today() ? a.breakIds.filter((p) => p !== id) : [];
        return { date: today(), presentIds: present ? Array.from(new Set([...base, id])) : base.filter((p) => p !== id), breakIds: breaks };
      });
      return true;
    },
    [notify]
  );

  const setOnBreak = useCallback(
    (id: string, onBreak: boolean) => {
      const { crew: c } = live.current;
      if (!onBreak) {
        setAttendance((a) => ({ ...a, breakIds: a.breakIds.filter((p) => p !== id) }));
        return true;
      }
      if (!c.presentIds.includes(id) || c.onJobIds.includes(id)) return false;
      // A break must not leave fewer available mechanics than SOS jobs already promised.
      if (c.presentIds.length - c.breakIds.length - 1 < c.committedJobs) {
        notify({ icon: '⛔', title: 'විවේකයට යැවිය නොහැක', body: 'පොරොන්දු වූ SOS රැකියා සඳහා කාර්මිකයන් ප්‍රමාණවත් නොවේ.', tone: 'danger' });
        return false;
      }
      setAttendance((a) => ({ ...a, breakIds: Array.from(new Set([...a.breakIds, id])) }));
      return true;
    },
    [notify]
  );

  // ---------- Reviews ----------
  /** Empty text removes the reply. */
  const replyReview = useCallback((id: string, text: string) => {
    const t = text.trim();
    setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, reply: t ? { text: t, at: Date.now() } : undefined } : r)));
  }, []);

  // ---------- SOS dispatch ----------
  const declineRequest = useCallback(
    (id: string) => {
      const r = live.current.requests.find((x) => x.id === id);
      if (!r) return;
      logAnswer(r.requestedAt);
      setRequests((prev) => prev.filter((x) => x.id !== id));
      showGone(r, 'declined');
    },
    [logAnswer, showGone]
  );

  const undoDecline = useCallback(
    (id: string) => {
      const g = goneRequests.find((x) => x.request.id === id && x.reason === 'declined');
      if (!g) return;
      setGoneRequests((prev) => prev.filter((x) => x !== g));
      setRequests((prev) => [g.request, ...prev.filter((r) => r.id !== id)]);
    },
    [goneRequests]
  );

  const returnToInbox = (d: Dispatch) => {
    setRequests((prev) => [d.request, ...prev.filter((r) => r.id !== d.request.id)].sort((a, b) => b.requestedAt - a.requestedAt));
    setDispatches((prev) => prev.filter((x) => x.id !== d.id));
    // Given back to the inbox: nobody holds it any more, so another garage can take it.
    sosClaimsRef.current = releaseSos(sosClaimsRef.current, d.request.id, live.current.profile.id);
  };

  const openDispatch = useCallback(
    (requestId: string) => {
      const { sosOn: on, crew: c, solo: alone, dispatches: ds } = live.current;
      const reason = sosBlockReason(on, c, alone);
      if (reason) {
        notify({ icon: '⛔', duringSos: true, title: 'නව SOS භාර ගත නොහැක', body: reason, tone: 'danger' });
        return;
      }
      // Only one request is "being considered" at a time; any other goes back.
      ds.filter((d) => !isCommitted(d) && d.stage !== 'done').forEach(returnToInbox);
      const request = live.current.requests.find((r) => r.id === requestId);
      if (!request) return;
      const claim = claimSos(sosClaimsRef.current, requestId, live.current.profile.id, Date.now());
      if (!claim.ok) {
        // Another garage took it first: it is no longer offered here.
        setRequests((prev) => prev.filter((r) => r.id !== requestId));
        notify({ icon: '⛔', duringSos: true, title: 'නව SOS භාර ගත නොහැක', body: 'මෙම ඉල්ලීම වෙනත් ගරාජයක් දැනටමත් පිළිගත්තා', tone: 'danger' });
        return;
      }
      sosClaimsRef.current = claim.claims;
      logAnswer(request.requestedAt);
      setRequests((prev) => prev.filter((r) => r.id !== requestId));
      // Accept is asked once, on the request sheet: a team owner picks the technician next, a solo owner is on the way.
      const taken: Dispatch = { id: request.id, request, stage: 'assign', startedAt: Date.now() };
      setDispatches((list) => [
        ...list,
        !alone ? taken : { ...taken, stage: 'enroute', mechanicId: 'owner', vanId: 'own', enrouteAt: Date.now(), techMode: 'manual' },
      ]);
      setOpenId(request.id);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify]
  );

  const resumeDispatch = useCallback((id: string) => setOpenId(id), []);

  const closeDispatch = useCallback(() => {
    const id = live.current.openId;
    if (!id) return;
    setDispatches((prev) => prev.filter((d) => d.id !== id));
    setOpenId(null);
  }, []);

  /** The owner cancelled on the way: the call-out fee is due, recorded like any closed job. `received` is left out when the garage has not been asked yet. */
  const bookCancelled = (d: Dispatch, received?: number) => {
    const info = breakdownInfo(d.request.breakdownId);
    const id = `b-${d.request.id}`;
    const fee = d.ownerCancelled?.fee ?? 0;
    // Cancelled before anyone set off: nothing is due, so it is a cancelled job and no payment is asked.
    if (fee === 0) {
      setBookings((prev) => [
        { id, source: 'sos', title: info.label, icon: info.icon, customer: d.request.customer, vehicle: d.request.vehicle, address: d.request.location.address, coords: d.request.location.coords, doorstep: false, scheduledAt: d.startedAt, price: 0, status: 'cancelled', cancelled: { at: Date.now(), by: 'owner', reason: 'පිටත් වීමට පෙර', feeNote: 'පැමිණීමේ ගාස්තුවක් නැත.' } },
        ...prev,
      ]);
      setDispatches((prev) => prev.filter((x) => x.id !== d.id));
      return;
    }
    const payment = received === undefined ? undefined : makePayment(fee, received);
    setBookings((prev) => [
      { id, source: 'sos', title: info.label, icon: info.icon, customer: d.request.customer, vehicle: d.request.vehicle, address: d.request.location.address, coords: d.request.location.coords, doorstep: false, scheduledAt: d.startedAt, price: fee, calloutOnly: true, ownerCancelFee: true, status: 'completed', completedAt: Date.now(), progress: { stage: 'closed', closeCode: '', closedAt: Date.now(), ...(payment ? { payment } : {}) } },
      ...prev,
    ]);
    setDispatches((prev) => prev.filter((x) => x.id !== d.id));
    // Simulated customer: confirms a balance record a little later.
    if (payment?.status === 'partial')
      later(() => {
        const cur = findBooking(id)?.progress?.payment;
        if (cur?.confirm === 'pending') patchProgress(id, { payment: { ...cur, confirm: 'confirmed', decidedAt: Date.now() } });
      }, CUSTOMER_REPLY_MS);
  };

  const acknowledgeOwnerCancel = useCallback((received?: number) => {
    const d = findDispatch(live.current.openId);
    if (d?.ownerCancelled) bookCancelled(d, received);
    setOpenId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** The garage cannot come after accepting (before arriving): the owner pays nothing, and the reason stays on the garage's record. */
  const dropAccepted = useCallback((reason: string) => {
    const d = findDispatch(live.current.openId);
    if (!d) return;
    const info = breakdownInfo(d.request.breakdownId);
    setBookings((prev) => [
      { id: `b-${d.request.id}`, source: 'sos', title: info.label, icon: info.icon, customer: d.request.customer, vehicle: d.request.vehicle, address: d.request.location.address, coords: d.request.location.coords, doorstep: false, scheduledAt: d.startedAt, price: 0, status: 'cancelled', cancelled: { at: Date.now(), by: 'garage', reason, feeNote: 'පැමිණීමේ ගාස්තුවක් නැත.' } },
      ...prev,
    ]);
    setDispatches((prev) => prev.filter((x) => x.id !== d.id));
    setOpenId(null);
    notify({ icon: '🚫', title: 'එන්න බැරි බව යැව්වා', body: `${d.request.customer.name}ට දැනුම් දුන්නා. ගාස්තුවක් නැත.`, tone: 'primary' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notify]);

  // SIMULATED: about one owner in seven cancels, before the technician sets off (free) or on the way (the call-out fee). Replace with the backend's event.
  const cancelRolled = useRef(new Set<string>());
  useEffect(() => {
    dispatches.forEach((d) => {
      const waiting = d.stage === 'assign' || d.stage === 'techAccept';
      if (!waiting && d.stage !== 'enroute') return;
      const key = `${d.id}:${waiting ? 'waiting' : 'road'}`;
      if (cancelRolled.current.has(key)) return;
      cancelRolled.current.add(key);
      if (Math.random() > 0.15) return;
      later(() => {
        const cur = findDispatch(d.id);
        if (!cur || cur.ownerCancelled) return;
        if (waiting ? cur.stage !== 'assign' && cur.stage !== 'techAccept' : cur.stage !== 'enroute') return;
        const fee = waiting ? 0 : cur.request.calloutFee;
        const withFlag = { ...cur, ownerCancelled: { fee, at: Date.now() } };
        notify({ icon: '🚫', duringSos: true, title: 'පාරිභෝගිකයා ඉල්ලීම අවලංගු කළා', body: fee ? `පැමිණීමේ ගාස්තුව රු. ${fee.toLocaleString('en-US')} අයකරගත යුතුයි.` : 'කිසිවෙක් පිටත් වී නොමැති නිසා ගාස්තුවක් නැත.', tone: 'primary' });
        if (live.current.openId === d.id) patch(d.id, { ownerCancelled: withFlag.ownerCancelled });
        else bookCancelled(withFlag);
      }, 8000);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatches]);

  const leaveDispatch = useCallback(() => {
    const d = findDispatch(live.current.openId);
    if (d?.ownerCancelled) bookCancelled(d);
    else if (d && d.stage === 'done') setDispatches((prev) => prev.filter((x) => x.id !== d.id));
    else if (d && !isCommitted(d)) returnToInbox(d);
    setOpenId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setStage = useCallback(
    (stage: DispatchStage) => {
      const id = live.current.openId;
      // SOS accept goes straight to enroute: start the trip clock the drive progress reads.
      if (id) patch(id, stage === 'enroute' ? { stage, enrouteAt: Date.now() } : { stage });
    },
    [patch]
  );

  // The price path (owner's rule): inspect first, send a price, the owner approves exactly that amount.
  // Any later change goes back to the owner; until then the approved price stands.
  const sendSosPrice = (id: string, price: SosPrice) => {
    const d = findDispatch(id);
    if (!d) return;
    const change = !!d.priceApproved;
    if (change) patch(id, { priceChange: { price, status: 'pending' } });
    // The arrival ETA lives on quote.etaMin and the trip is already past, so it is kept as it was.
    else patch(id, { price, quote: { price: sosPriceTotal(price), etaMin: d.quote?.etaMin ?? 0 }, repair: undefined, estimateDeclined: false, stage: 'awaitingCustomer' });
    later(() => answerSosPrice(id, price.id, change), CUSTOMER_REPLY_MS);
  };

  /** SIMULATED owner answer: about one in four say no. Replace with the backend's answer. */
  const answerSosPrice = (id: string, priceId: string, change: boolean) => {
    const d = findDispatch(id);
    const sent = change ? d?.priceChange?.price : d?.price;
    // Withdrawn or replaced in the meantime: there is nothing to answer.
    if (!d || !sent || sent.id !== priceId || (!change && d.stage !== 'awaitingCustomer')) return;
    const total = sosPriceTotal(sent);
    const yes = Math.random() >= 0.25;
    if (change) {
      if (yes) {
        patch(id, { price: sent, priceChange: undefined, quote: { price: total, etaMin: d.quote?.etaMin ?? 0 }, repair: { amount: total, needed: true } });
        // A new part, or a new shop for one that could not be supplied, is ordered; the same one is already on its way.
        if (d.partState === 'unavailable' || sent.part?.shopName !== d.price?.part?.shopName || sent.part?.source !== d.price?.part?.source) startPart(id, sent);
      }
      else patch(id, { priceChange: { price: sent, status: 'rejected' } });
      notify(yes ? { icon: '🤝', duringSos: true, title: 'අලුත් මිල අනුමත කළා', body: `රු. ${total.toLocaleString()}`, tone: 'success' } : { icon: '🙅', duringSos: true, title: 'අලුත් මිල අනුමත කළේ නැහැ', body: 'පැරණි මිලට අනුමත වැඩ පමණක් කරන්න.', tone: 'primary' });
      if (isApp(id)) continueRepair(id);
      return;
    }
    if (!yes) {
      patch(id, { estimateDeclined: true, repair: { amount: 0, needed: false } });
      notify({ icon: '🙅', duringSos: true, title: 'පාරිභෝගිකයා මිල අනුමත කළේ නැහැ', body: 'පැමිණීමේ ගාස්තුව පමණක් ගෙවේ.', tone: 'primary' });
      if (isApp(id)) techEndsRefused(id);
      return;
    }
    patch(id, { stage: 'repairing', priceApproved: true, repair: { amount: total, needed: true } });
    startPart(id, sent);
    notify({ icon: '🤝', duringSos: true, title: 'පාරිභෝගිකයා මිල අනුමත කළා!', body: `රු. ${total.toLocaleString()} · අලුත්වැඩියාව ආරම්භ කරන්න.`, tone: 'success' });
    if (isApp(id)) askManagerForMore(id);
  };

  const sendSosEstimate = useCallback((price: SosPrice) => {
    const id = live.current.openId;
    if (id) sendSosPrice(id, price);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Takes back a price the owner has not answered yet. */
  const withdrawSosPrice = useCallback(() => {
    const id = live.current.openId;
    const d = findDispatch(id);
    if (!id || !d) return;
    if (d.priceChange) patch(id, { priceChange: undefined });
    else if (d.stage === 'awaitingCustomer') patch(id, { stage: 'arrived', price: undefined, quote: undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // No technicians on the team: the owner takes the job himself on his own vehicle, no assign step.
  const assignOwnSelf = useCallback(() => {
    const id = live.current.openId;
    if (!id) return;
    patch(id, { mechanicId: 'owner', vanId: 'own', stage: 'enroute', enrouteAt: Date.now(), techMode: 'manual' });
  }, [patch]);

  const assignCrew = useCallback(
    (mechanicId: string, vanId: string) => {
      const id = live.current.openId;
      // The owner's own row in the assign step: he goes himself, with the vehicle he picked.
      if (id && mechanicId === 'owner') {
        patch(id, { mechanicId, vanId, stage: 'enroute', enrouteAt: Date.now(), techMode: 'manual' });
        return;
      }
      const c = live.current.crew;
      if (!id || !c.presentIds.includes(mechanicId) || c.breakIds.includes(mechanicId) || c.onJobIds.includes(mechanicId)) return;
      const member = live.current.team.find((m) => m.id === mechanicId);
      if (member?.hasApp) {
        patch(id, { mechanicId, vanId, stage: 'techAccept', techMode: 'app' });
        runTechSim(id);
      } else {
        patch(id, { mechanicId, vanId, stage: 'enroute', enrouteAt: Date.now(), techMode: 'manual' });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patch]
  );

  const setRepair = useCallback(
    (amount: number, needed: boolean) => {
      const id = live.current.openId;
      if (id) patch(id, { repair: { amount, needed } });
    },
    [patch]
  );

  const completeRepair = useCallback(() => {
    const id = live.current.openId;
    if (id) finishRepair(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** The work is finished: straight to the owner's closing code. Giving the code is their confirmation that it is done. */
  const finishRepair = (id: string) => {
    patch(id, (d) => ({ stage: 'qr', closeCode: d.closeCode ?? makeCloseCode() }));
  };

  const cannotDoJob = useCallback(
    (reason: string) => {
      const d = findDispatch(live.current.openId);
      // On arrival, or later when the shop cannot supply the part and there is no other way.
      if (!d || !(d.stage === 'arrived' || (d.stage === 'repairing' && d.partState === 'unavailable'))) return;
      patch(d.id, { priceChange: undefined, cannotDo: reason, repair: { amount: 0, needed: false } });
      finishRepair(d.id);
      notify({ icon: '✋', duringSos: true, title: 'කළ නොහැකි බව යැව්වා', body: `${d.request.customer.name}ට දැනුම් දුන්නා. පැමිණීමේ ගාස්තුව පමණක් අයකරගන්න.`, tone: 'primary' });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [patch, notify]
  );

  /** SIMULATED owner answer to the move (about one in four say no) and payment of a tow contact. Replace with the backend's events. */
  const answerSosMove = (id: string, towId: string) => {
    const d = findDispatch(id);
    const move = d?.move;
    if (!d || !move || move.tow.id !== towId || move.state !== 'asked') return;
    if (Math.random() < 0.25) {
      patch(id, { move: undefined });
      notify({ icon: '🙅', duringSos: true, title: 'ගෙන යාමට එකඟ වූයේ නැහැ', body: 'වෙනත් ක්‍රමයක් තෝරන්න.', tone: 'primary' });
      return;
    }
    const state = move.tow.move === 'contactTow' ? 'paying' : move.tow.move === 'onGarage' ? 'waiting' : 'photos';
    patch(id, { move: { ...move, state } });
    notify({ icon: '🤝', duringSos: true, title: 'ගෙන යාමට එකඟ වුණා', body: d.request.customer.name, tone: 'success' });
    if (state === 'paying') later(() => towPaid(id, towId), CUSTOMER_REPLY_MS);
  };

  /** SIMULATED: the owner says the tow contact is paid. */
  const towPaid = (id: string, towId: string) => {
    const cur = findDispatch(id);
    if (cur?.move?.tow.id !== towId || cur.move.state !== 'paying') return;
    patch(id, { move: { ...cur.move, state: 'waiting' } });
    notify({ icon: '💰', duringSos: true, title: `${cur.move.tow.contactName} වෙත ගෙවූ බව දැන්වුවා`, body: cur.request.customer.name, tone: 'success' });
  };

  const sendSosMove = useCallback((tow: SosTow) => {
    const d = findDispatch(live.current.openId);
    if (!d || d.stage !== 'arrived' || d.move) return;
    patch(d.id, { move: { tow, state: 'asked', photos: [] } });
    later(() => answerSosMove(d.id, tow.id), CUSTOMER_REPLY_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const withdrawSosMove = useCallback(() => {
    const d = findDispatch(live.current.openId);
    if (d?.move?.state === 'asked') patch(d.id, { move: undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startMovePhotos = useCallback(() => {
    const d = findDispatch(live.current.openId);
    if (d?.move?.state === 'waiting') patch(d.id, { move: { ...d.move, state: 'photos' } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setMovePhoto = useCallback((side: number, uri: string) => {
    const d = findDispatch(live.current.openId);
    if (d?.move?.state !== 'photos') return;
    const photos = SOS_CONDITION_SIDES.map((_, i) => (i === side ? uri : (d.move!.photos[i] ?? '')));
    patch(d.id, { move: { ...d.move, photos } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendMovePhotos = useCallback(() => {
    const d = findDispatch(live.current.openId);
    if (d?.move?.state !== 'photos' || SOS_CONDITION_SIDES.some((_, i) => !d.move!.photos[i])) return;
    patch(d.id, { move: { ...d.move, state: 'ready' }, repair: { amount: 0, needed: false }, stage: 'qr', closeCode: d.closeCode ?? makeCloseCode() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** "I still have work to do": from the code step back to the repair. */
  const backToRepair = useCallback(() => {
    const id = live.current.openId;
    if (id) patch(id, { stage: 'repairing' });
  }, [patch]);

  const confirmQrScan = useCallback(() => {
    const id = live.current.openId;
    if (id) closeWithQr(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const closeWithQr = (id: string) => {
    const d = findDispatch(id);
    if (!d) return; // SOS jobs have no quote stage, so QR close must not depend on one
    // The vehicle goes to the garage: nothing is paid now, and the job carries on as a garage job.
    if (d.move) {
      bringIn(d, d.move);
      patch(d.id, { stage: 'done' });
      return;
    }
    // The technician earns the call-out fee plus whatever repair was actually done.
    const repairCharge = d.repair?.needed ? d.repair.amount : 0;
    const total = d.request.calloutFee + repairCharge;
    const info = breakdownInfo(d.request.breakdownId);
    setBookings((prev) => [
      {
        id: `b-${d.request.id}`,
        source: 'sos',
        title: info.label,
        icon: info.icon,
        customer: d.request.customer,
        vehicle: d.request.vehicle,
        address: d.request.location.address,
        coords: d.request.location.coords,
        doorstep: false,
        scheduledAt: d.startedAt,
        price: total,
        calloutOnly: total === d.request.calloutFee,
        status: 'completed',
        completedAt: Date.now(),
        // Handed over, not yet paid: the same payment record as a workshop job. A technician answers it in their own app (simulated: paid in full).
        progress: {
          stage: 'closed',
          closeCode: d.closeCode ?? '',
          closedAt: Date.now(),
          ...(d.techMode === 'app' ? { payment: makePayment(total, total) } : {}),
        },
      },
      ...prev,
    ]);
    // 'done' is not committed, so the mechanic is free again. The done step waits for the owner's rating.
    patch(d.id, { stage: 'done' });
    simulateOwnerRating(d.request);
  };

  /** The garage job an SOS turns into: the call-out fee and the garage's own tow are already on its bill. */
  const bringIn = (d: Dispatch, move: NonNullable<Dispatch['move']>) => {
    const info = breakdownInfo(d.request.breakdownId);
    const towFee = sosTowOnBill(move.tow);
    const { request } = d;
    setBookings((prev) => [
      {
        id: `b-${request.id}`,
        source: 'direct',
        fromSos: true,
        title: info.label,
        icon: info.icon,
        customer: request.customer,
        vehicle: request.vehicle,
        address: request.location.address,
        coords: request.location.coords,
        doorstep: false,
        scheduledAt: Date.now(),
        price: request.calloutFee + towFee,
        status: 'scheduled',
        // The vehicle was handed over at the breakdown (photos and the owner's code): it is not received or photographed again.
        progress: {
          ...newWorkshopProgress(),
          checkInPhotos: move.photos,
          handoverConfirmedAt: Date.now(),
          sosFees: {
            callout: request.calloutFee,
            ownTow: towFee,
            move: move.tow.move,
            paidTow: move.tow.move === 'contactTow' ? { name: move.tow.contactName ?? '', fee: move.tow.fee } : undefined,
            technician: live.current.team.find((m) => m.id === d.mechanicId)?.name,
          },
        },
        warrantyMonths: DEFAULT_WARRANTY_MONTHS,
        job: {
          id: request.id,
          categoryId: sosJobCategory(request.breakdownId),
          description: request.note ?? '',
          customer: request.customer,
          vehicle: request.vehicle,
          sparePart: 'GarageChoice',
          doorstep: false,
          location: request.location,
          distanceKm: request.distanceKm,
          photos: [...(request.photos ?? []), ...move.photos],
          voiceNotes: request.voice ? [request.voice] : [],
        },
        note: `SOS එකෙන්: පැමිණීමේ ගාස්තුව රු. ${request.calloutFee.toLocaleString('en-US')}${towFee ? ` · ටෝ ගාස්තුව රු. ${towFee.toLocaleString('en-US')}` : ''}`,
      },
      ...prev,
    ]);
  };

  /**
   * SIMULATED owner rating, sent after the technician's QR scan closes the job: stars, the owner's
   * tags and a review text, which also fill the booking's rating. Replace this with the backend's review.
   */
  const simulateOwnerRating = (request: SOSRequest) => {
    later(() => {
      const rating = Math.random() < 0.75 ? 5 : 4;
      const tags = rating === 5 ? OWNER_GOOD_TAGS.slice(0, 3) : OWNER_GOOD_TAGS.slice(0, 2);
      setBookings((prev) => prev.map((b) => (b.id === `b-${request.id}` ? { ...b, rating } : b)));
      setReviews((prev) => [
        { id: `r-${request.id}`, customer: request.customer.name, rating, dimensions: { quality: rating, pricing: 5, onTime: 5, communication: rating }, tags, text: 'ඉක්මනින් පැමිණ ගැටලුව විසඳුවා. ස්තූතියි!', at: Date.now() },
        ...prev,
      ]);
    }, OWNER_RATING_MS);
  };

  // ---------- Technician app (simulated until a backend relays it) ----------
  const isApp = (id: string) => findDispatch(id)?.techMode === 'app';
  const techName = (id: string) => live.current.team.find((m) => m.id === findDispatch(id)?.mechanicId)?.name ?? 'තාක්ෂණිකයා';

  /** The technician's steps as they would arrive from the technician app. Each step starts the next, so a job put back after a restart carries on from its own. */
  const runTechSim = (id: string) => {
    later(() => {
      if (!isApp(id) || findDispatch(id)?.stage !== 'techAccept') return;
      patch(id, { stage: 'enroute', enrouteAt: Date.now() });
      notify({ icon: '📱', duringSos: true, title: `${techName(id)} රැකියාව පිළිගත්තා`, body: 'සජීවී ස්ථානය බෙදා ගනිමින් ගමනේ.', tone: 'success' });
      techDrives(id, DRIVE_MS);
    }, TECH_ACCEPT_MS);
  };
  const techDrives = (id: string, ms: number) => {
    later(() => {
      if (!isApp(id) || findDispatch(id)?.stage !== 'enroute') return;
      patch(id, { stage: 'arrived' });
      notify({ icon: '📍', duringSos: true, title: `${techName(id)} ස්ථානයට පැමිණියා`, body: 'පරීක්ෂාව ආරම්භ කරමින්.', tone: 'primary' });
      techInspects(id);
    }, ms);
  };
  const techInspects = (id: string) => {
    later(() => {
      if (!isApp(id) || findDispatch(id)?.stage !== 'arrived') return;
      sendSosPrice(id, { id: `sp-${Date.now()}`, note: 'පරීක්ෂා කළා. පහත වැඩ අවශ්‍යයි.', lines: [{ label: 'වැඩ කුලිය', price: 1500 }, { label: 'අමතර කොටස', price: 1500 }] });
    }, TECH_STEP_MS);
  };

  /** While repairing, the technician finds more work: the manager is asked first, then the owner. */
  const askManagerForMore = (id: string) => {
    later(() => {
      const d = findDispatch(id);
      if (!isApp(id) || d?.stage !== 'repairing') return;
      const quote = d.quote?.price ?? 0;
      const asked = Math.round((quote * 1.3) / 50) * 50;
      patch(id, { priceApproval: { amount: asked, status: 'pending', askedAt: Date.now() } });
      notify({ icon: '🚨', duringSos: true, title: 'SOS — ක්ෂණික අනුමැතියක් අවශ්‍යයි', body: `${techName(id)} අලුත්වැඩියාවට රු. ${asked.toLocaleString()} ඉල්ලයි (අනුමත මිල රු. ${quote.toLocaleString()}).`, tone: 'danger' });
    }, TECH_STEP_MS);
  };

  /** After the price is settled: the work goes on, then the owner's QR. */
  const continueRepair = (id: string) => {
    later(() => {
      if (!isApp(id)) return;
      later(() => {
        if (!isApp(id)) return;
        later(() => {
          if (!isApp(id) || findDispatch(id)?.stage !== 'repairing') return;
          finishRepair(id);
          techScans(id);
        }, TECH_STEP_MS);
      }, TECH_STEP_MS);
    }, TECH_STEP_MS);
  };
  /** The price was refused: no repair, only the call-out fee, closed with the owner's QR like any other job. */
  const techEndsRefused = (id: string) => {
    later(() => {
      const d = findDispatch(id);
      if (!isApp(id) || d?.stage !== 'awaitingCustomer' || !d.estimateDeclined) return;
      finishRepair(id);
      techScans(id);
    }, TECH_STEP_MS);
  };
  /** The technician scans the owner's QR once it is shown. */
  const techScans = (id: string) => {
    later(() => {
      if (!isApp(id) || findDispatch(id)?.stage !== 'qr') return;
      closeWithQr(id);
      notify({ icon: '🔳', duringSos: true, title: `${techName(id)} QR ස්කෑන් කළා`, body: 'රැකියාව වසා බිල්පත ගෙවන ලදී.', tone: 'success' });
    }, CUSTOMER_REPLY_MS + TECH_STEP_MS);
  };

  const approveRepairPriceFor = useCallback((id: string, approved: boolean) => {
    const d = findDispatch(id);
    if (!d?.priceApproval || d.priceApproval.status !== 'pending') return;
    patch(id, { priceApproval: { ...d.priceApproval, status: approved ? 'approved' : 'rejected' } });
    // The manager's yes is not enough: a changed price still goes to the owner.
    const extra = d.priceApproval.amount - (d.quote?.price ?? 0);
    if (approved && d.price && extra > 0) sendSosPrice(id, { id: `sp-${Date.now()}`, note: 'තවත් දෝෂයක් හමු විය.', part: d.price.part, lines: [...d.price.lines, { label: 'අමතර වැඩ', price: extra }] });
    else if (isApp(id)) continueRepair(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const approveRepairPrice = useCallback(
    (approved: boolean) => {
      const id = live.current.openId;
      if (id) approveRepairPriceFor(id, approved);
    },
    [approveRepairPriceFor]
  );

  /** Parts ordered for SOS jobs that failed once, so the simulation does not fail the replacement too. */
  const noStockDone = useRef(new Set<string>());
  /**
   * The approved price has an OnMart part: it is ordered and on its way. SIMULATED: it arrives a little later; in dev builds,
   * "no stock" in the fault note makes the shop say it cannot supply it (once).
   */
  const startPart = (id: string, price: SosPrice) => {
    const part = price.part;
    if (part?.source !== 'mart') return patch(id, { partState: undefined });
    patch(id, { partState: 'coming' });
    const fails = __DEV__ && price.note.toLowerCase().includes('no stock') && !noStockDone.current.has(id);
    if (fails) noStockDone.current.add(id);
    later(() => {
      const d = findDispatch(id);
      if (!d || d.partState !== 'coming' || d.price?.part?.shopName !== part.shopName) return;
      patch(id, { partState: fails ? 'unavailable' : 'arrived' });
      notify(
        fails
          ? { icon: '⚠️', duringSos: true, title: `${part.shopName} හට දිය නොහැක`, body: `${part.name} · වෙනත් වෙළඳසැලක් තෝරන්න.`, tone: 'danger' }
          : { icon: '📦', duringSos: true, title: 'කොටස ලැබුණා', body: part.name, tone: 'success' }
      );
    }, fails ? PART_ANSWER_MS : PART_ARRIVE_MS);
  };

  const takeOverDispatch = useCallback(() => {
    const id = live.current.openId;
    const d = findDispatch(id);
    if (!id || !d) return;
    patch(id, { techMode: 'manual', ...(d.stage === 'techAccept' ? { stage: 'enroute' as const, enrouteAt: Date.now() } : {}) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- Live SOS jobs kept on the phone (utils/sosLive.ts) ----------
  /** The answers a job was waiting for when the app closed. SIMULATED like the answers themselves: with a backend they simply arrive. */
  const resumeSos = (d: Dispatch, rated: boolean) => {
    const { id, move, price, priceChange } = d;
    if (d.ownerCancelled) return;
    if (move?.state === 'asked') later(() => answerSosMove(id, move.tow.id), CUSTOMER_REPLY_MS);
    if (move?.state === 'paying') later(() => towPaid(id, move.tow.id), CUSTOMER_REPLY_MS);
    if (d.stage === 'awaitingCustomer' && price && !d.estimateDeclined) later(() => answerSosPrice(id, price.id, false), CUSTOMER_REPLY_MS);
    if (priceChange?.status === 'pending') later(() => answerSosPrice(id, priceChange.price.id, true), CUSTOMER_REPLY_MS);
    if (d.partState === 'unavailable') noStockDone.current.add(id);
    if (d.partState === 'coming' && price) startPart(id, price);
    if (d.stage === 'done' && !move && !rated) simulateOwnerRating(d.request);
    if (d.techMode !== 'app') return;
    if (d.stage === 'techAccept') runTechSim(id);
    else if (d.stage === 'enroute') techDrives(id, Math.max(TECH_STEP_MS, (d.enrouteAt ?? 0) + DRIVE_MS - Date.now()));
    else if (d.stage === 'arrived') techInspects(id);
    else if (d.stage === 'awaitingCustomer' && d.estimateDeclined) techEndsRefused(id);
    else if (d.stage === 'repairing' && !d.priceApproval) askManagerForMore(id);
    // Waiting for the manager or for the owner's answer to a new price: that answer carries the job on.
    else if (d.stage === 'repairing' && d.priceApproval?.status !== 'pending' && priceChange?.status !== 'pending') continueRepair(id);
    else if (d.stage === 'qr') techScans(id);
  };

  const sosDrafts = useRef<Record<string, SosDraft>>({});
  // Nothing is saved before the old copy has been read, or an empty start would wipe it.
  const [sosReady, setSosReady] = useState(false);
  const sosLoading = useRef(false);
  useEffect(() => {
    // Once per start: a hot reload re-runs effects and must not put the jobs back twice.
    if (sosLoading.current) return;
    sosLoading.current = true;
    loadSosLive(Date.now()).then((saved) => {
      if (saved) {
        sosDrafts.current = saved.drafts;
        saved.dispatches.forEach((d) => {
          const claim = claimSos(sosClaimsRef.current, d.id, live.current.profile.id, d.startedAt);
          if (claim.ok) sosClaimsRef.current = claim.claims;
          // The simulated owner already had the chance to cancel.
          cancelRolled.current.add(`${d.id}:waiting`).add(`${d.id}:road`);
        });
        setBookings((prev) => [...saved.bookings.filter((b) => !prev.some((p) => p.id === b.id)), ...prev]);
        setDispatches((prev) => [...saved.dispatches.filter((d) => !prev.some((p) => p.id === d.id)), ...prev]);
        setOpenId((cur) => cur ?? saved.openId);
        saved.dispatches.forEach((d) => {
          resumeSos(d, !!saved.bookings.find((b) => b.id === `b-${d.id}`)?.rating);
          // Android may have cleared a photo from its cache: that side is taken again.
          if (d.move?.state === 'photos')
            d.move.photos.forEach((uri, side) => {
              if (uri) Image.getSize(uri, () => undefined, () => patch(d.id, (x) => (x.move ? { move: { ...x.move, photos: x.move.photos.map((p, i) => (i === side && p === uri ? '' : p)) } } : {})));
            });
        });
        const running = saved.dispatches.find(isCommitted);
        if (running) notify({ icon: '💾', duringSos: true, title: 'SOS රැකියාව සුරැකී ඇත', body: `${running.request.customer.name} · නැවතුණු තැනින් ඉදිරියට යන්න.`, tone: 'primary' });
      }
      setSosReady(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveLive = useRef<() => void>(() => undefined);
  saveLive.current = () => {
    if (!sosReady) return;
    const has = (id: string) => dispatches.some((d) => d.id === id);
    saveSosLive({
      dispatches,
      openId,
      drafts: Object.fromEntries(Object.entries(sosDrafts.current).filter(([id]) => has(id))),
      bookings: bookings.filter((b) => dispatches.some((d) => b.id === `b-${d.id}`)),
    });
  };
  useEffect(() => saveLive.current(), [sosReady, dispatches, openId, bookings]);

  // Typing is saved shortly after the last key, not on every one.
  const draftTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const sosDraft = useCallback((id: string) => sosDrafts.current[id], []);
  const keepSosDraft = useCallback((id: string, draft: SosDraft) => {
    if (draft.price || draft.moving) sosDrafts.current[id] = draft;
    else if (sosDrafts.current[id]) delete sosDrafts.current[id];
    else return;
    clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => saveLive.current(), 400);
  }, []);

  // ---------- Bidding ----------
  const placeBid = useCallback(
    (job: FeedJob, input: Pick<MyBid, 'price' | 'travelFee' | 'warrantyMonths' | 'estHours' | 'note'>) => {
      const jobId = job.id;
      // A won bid is booked tomorrow: it has to fit tomorrow's room (limited garages only).
      if (intakeRef.current(dayStart(Date.now()) + 24 * HOUR).remaining < input.price) {
        notify({ icon: '⚖️', title: 'හෙට දෛනික සීමාව පිරී ඇත', body: 'ඉඩ ඇති වූ විට නැවත ලංසු තබන්න — හෝ දායකත්වය බලන්න.', tone: 'danger' });
        return;
      }
      const existing = live.current.bids.find((b) => b.jobId === jobId && b.status === 'pending');
      if (!existing && job.postedAt) logAnswer(job.postedAt);
      const bid: MyBid = { ...input, id: existing?.id ?? `bid-${Date.now()}`, jobId, job, submittedAt: Date.now(), status: 'pending' };
      flyTo('bid');
      setBids((prev) => [bid, ...prev.filter((b) => b.id !== bid.id)]);

      // The owner compares bids and decides; re-submitting (editing) restarts the clock.
      later(() => {
        const current = live.current.bids.find((b) => b.id === bid.id);
        if (!current || current.status !== 'pending' || current.submittedAt !== bid.submittedAt) return;
        // The travel fee is the owner's agreed compensation, not part of the price compared with the market.
        const won = bidWins(job, current.price - (current.travelFee ?? 0));
        // A lost bid keeps the winning garage's offer, so the record can show who won and on what terms.
        const rival = RIVAL_GARAGES[Math.floor(Math.random() * RIVAL_GARAGES.length)];
        const outcome = won ? undefined : { garageName: rival.name, price: Math.round(current.price * rival.factor), warrantyMonths: rival.warranty, estHours: rival.hours };
        setBids((prev) => prev.map((b) => (b.id === bid.id ? { ...b, status: won ? 'won' : 'lost', outcome } : b)));
        const cat = categoryInfo(job.categoryId);
        if (won) {
          const at = new Date(Date.now() + 24 * 60 * MIN);
          at.setHours(10, 0, 0, 0);
          setBookings((prev) => [{ ...bookingFrom(job, 'bid', at.getTime(), current.price, current.note, current.warrantyMonths), id: `b-${bid.id}`, travelFee: current.travelFee }, ...prev]);
          setFeed((prev) => prev.filter((j) => j.id !== jobId));
          flyTo('schedule');
          notify({ icon: '🏆', title: 'ඔබ ලංසුව දිනුවා!', body: `${cat.name} · ${job.customer.name} — වෙන් කිරීම කාලසටහනට එක් විය.`, tone: 'success' });
        } else {
          notify({ icon: '📉', title: 'ලංසුව අහිමි විය', body: `${cat.name} සඳහා පාරිභෝගිකයා අඩු මිලක් තෝරා ගත්තා.`, tone: 'danger' });
        }
      }, BID_DECISION_MS);
    },
    [later, notify]
  );

  const withdrawBid = useCallback((bidId: string) => setBids((prev) => prev.map((b) => (b.id === bidId ? { ...b, status: 'withdrawn' } : b))), []);

  // ---------- Direct bookings ----------
  const answerDirect = useCallback(
    (id: string, reply: { at: number; estimate: number; note: string }) => {
      const d = live.current.directs.find((x) => x.id === id);
      if (!d || d.status !== 'new') return;
      logAnswer(d.requestedAt);
      const cat = categoryInfo(d.categoryId);
      // Over the day's limit: never refused — offered the first day with room, same time.
      const day = firstDayWithRoom(reply.at, reply.estimate, (t) => intakeRef.current(t).remaining);
      const moved = day !== dayStart(reply.at);
      if (moved) reply = { ...reply, at: day + (reply.at - dayStart(reply.at)), note: reply.note || 'එදින ඉඩ නැති නිසා ඊළඟ නිදහස් දිනය යෝජනා කරමු.' };
      if (reply.at === d.preferredAt) {
        // The owner already chose this garage and this slot: accepting books it.
        setDirects((prev) => prev.filter((x) => x.id !== id));
        setBookings((prev) => [bookingFrom(d, 'direct', reply.at, reply.estimate, reply.note), ...prev]);
        flyTo('schedule');
        notify({
          icon: '✅',
          title: 'වෙන්කිරීම තහවුරු කළා',
          body: d.doorstep
            ? `${cat.name} · ${d.customer.name} — කාලසටහනට එක් විය.`
            : `${d.customer.name} හට ඔබගේ ස්ථානය සහ දුරකථන අංකය යැවුවා.`,
          tone: 'success',
        });
        return;
      }
      setDirects((prev) => prev.map((x) => (x.id === id ? { ...x, status: 'proposed', proposal: reply } : x)));
      notify(
        moved
          ? { icon: '⚖️', title: 'එම දිනයේ දෛනික සීමාව පිරී ඇත', body: `ප්‍රතික්ෂේප නොකර ඉඩ ඇති ඊළඟ දිනය (${formatDate(reply.at)}) ${d.customer.name} ට යෝජනා කළා.`, tone: 'primary' }
          : { icon: '📨', title: 'වෙනත් වේලාවක් යෝජනා කළා', body: `${d.customer.name} ගේ පිළිතුර බලාපොරොත්තුවෙන්.`, tone: 'primary' }
      );
      later(() => {
        const current = live.current.directs.find((x) => x.id === id);
        if (!current || current.status !== 'proposed') return;
        setDirects((prev) => prev.filter((x) => x.id !== id));
        if (Math.abs(reply.at - d.preferredAt) <= OWNER_ACCEPTS_WITHIN_MS) {
          setBookings((prev) => [bookingFrom(d, 'direct', reply.at, reply.estimate, reply.note), ...prev]);
          notify({ icon: '🤝', title: 'පාරිභෝගිකයා නව වේලාව පිළිගත්තා', body: `${cat.name} · ${d.customer.name} — කාලසටහනට එක් විය.`, tone: 'success' });
        } else {
          notify({ icon: '↩️', title: 'පාරිභෝගිකයා වෙනත් ගරාජයක් තෝරා ගත්තා', body: 'යෝජිත වේලාව ඉල්ලූ දිනයට වඩා බොහෝ දුරයි.', tone: 'danger' });
        }
      }, CUSTOMER_REPLY_MS);
    },
    [later, notify]
  );

  const declineDirect = useCallback(
    (id: string, reason: string) => {
      const d = live.current.directs.find((x) => x.id === id);
      if (!d) return;
      if (d.status === 'new') logAnswer(d.requestedAt);
      setDirects((prev) => prev.filter((x) => x.id !== id));
      // The request's card leaves the Jobs list with an animation and a red token drops away.
      flyTo('reject', id);
      notify({ icon: '👋', title: 'ඉල්ලීම ප්‍රතික්ෂේප කළා', body: `${d.customer.name} හට දැනුම් දුන්නා (${reason}) — ඔවුන්ට වෙනත් ගරාජයක් තෝරා ගත හැක.`, tone: 'primary' });
    },
    [notify]
  );

  // ---------- Bookings ----------
  const addPartsCost = useCallback(
    (id: string, amount: number) => setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, partsCost: (b.partsCost ?? 0) + amount } : b))),
    []
  );
  const shareLocation = useCallback(
    (id: string) => setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, locationSharedAt: Date.now() } : b))),
    []
  );
  // ---------- Workshop jobs ----------
  const liveBookings = useRef(bookings);
  liveBookings.current = bookings;
  const findBooking = (id: string) => liveBookings.current.find((b) => b.id === id);
  const patchProgress = useCallback(
    (id: string, change: Partial<WorkshopProgress>, booking?: Partial<Booking>) =>
      setBookings((prev) => prev.map((b) => (b.id === id && b.progress ? { ...b, ...booking, progress: { ...b.progress, ...change } } : b))),
    []
  );
  /** Simulation: the owner side's replies (the owner app answers for real once there's a backend). */
  const ownerDisputes = useRef(new Set<string>());

  const receiveVehicle = useCallback(
    (id: string, photos: string[], details?: { mileageKm?: number; fuel?: 'E' | '1/4' | '1/2' | '3/4' | 'F'; stays: boolean }) => {
      patchProgress(id, { stage: 'diagnosing', checkInPhotos: photos, receivedAt: Date.now(), ...(details ? { checkInMileageKm: details.mileageKm, checkInFuel: details.fuel, stays: details.stays } : {}) }, { status: 'inProgress' });
      // The customer answers in their own app that they handed the vehicle over; here it is simulated a little later. The garage can write the inspection report meanwhile.
      setTimeout(() => {
        let who = '';
        setBookings((prev) =>
          prev.map((x) => {
            if (x.id !== id || !x.progress || x.progress.handoverConfirmedAt) return x;
            who = `${x.customer.name} · ${x.title}`;
            return { ...x, progress: { ...x.progress, handoverConfirmedAt: Date.now() } };
          })
        );
        setTimeout(() => who && notify({ icon: '✅', title: 'පාරිභෝගිකයා වාහනය ලබා දුන් බව සනාථ කළා', body: who, tone: 'success', target: `job:${id}` }), 0);
      }, 20000);
      // Half an hour on and still no answer: a reminder (the garage's check-in photos stay as its record).
      later(() => {
        const cur = findBooking(id);
        if (cur?.progress && !cur.progress.handoverConfirmedAt) notify({ icon: '⏰', title: 'පාරිභෝගිකයා තවමත් වාහනය ලැබීම සනාථ කර නැත', body: `${cur.customer.name} · ${cur.title} — චැට් එකෙන් හෝ ඇමතුමකින් මතක් කරන්න.`, tone: 'primary' });
      }, 30 * 60 * 1000);
      notify({ icon: '🚗', title: 'වාහනය ලැබුණා — පාරිභෝගිකයා සනාථ කරන තෙක් රැඳී සිටී', body: 'පරීක්ෂා කර වාර්තාව අයිතිකරුට යවන්න.', tone: 'primary' });
    },
    [later, notify, patchProgress]
  );

  /** The vehicle of an SOS job reached the garage: one tap, no second check-in. */
  const arriveSosJob = useCallback(
    (id: string) => {
      const b = findBooking(id);
      if (!b?.progress?.sosFees || b.progress.stage !== 'booked') return;
      patchProgress(id, { stage: 'diagnosing', receivedAt: Date.now() }, { status: 'inProgress' });
      notify({ icon: '🚗', title: 'වාහනය ගරාජයේ', body: `පරීක්ෂා කර මිල ${b.customer.name} ට යවන්න.`, tone: 'success' });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patchProgress]
  );

  /** The owner said no to the repair: the vehicle goes back for the SOS fees alone, with the same bill, code and payment as any job. */
  const releaseSosJob = useCallback(
    (id: string) => {
      const p = findBooking(id)?.progress;
      if (!p?.sosFees || p.stage !== 'declined') return;
      const fees = stopFee(p);
      patchProgress(id, {
        stage: 'readyForHandover',
        closedAt: undefined,
        sosFees: { ...p.sosFees, refused: true },
        handover: { checklist: [], oldPartsKept: false, readyAt: Date.now(), bill: { labour: 0, parts: 0, total: fees, fees } },
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patchProgress]
  );

  const sendDiagnosis = useCallback(
    (id: string, report: DiagnosisReport) => {
      patchProgress(id, { stage: 'awaitingApproval', diagnosis: report });
      notify({ icon: '📨', title: 'පරීක්ෂා වාර්තාව යැව්වා', body: 'අයිතිකරුගේ අනුමැතිය බලාපොරොත්තුවෙන්.', tone: 'primary' });
      // Simulated owner: approves every line (owners can approve some or none in the owner app).
      later(() => {
        const b = findBooking(id);
        if (b?.progress?.stage !== 'awaitingApproval') return;
        const current = b.progress.diagnosis ?? report;
        // Dev builds: "refuse" in the findings makes the owner say no to the repair of an SOS job.
        if (__DEV__ && b.progress.sosFees && current.findings.toLowerCase().includes('refuse')) {
          patchProgress(id, { stage: 'declined', closedAt: Date.now(), decision: { approvedLineIds: [], declinedLineIds: current.lines.map((l) => l.id), decidedAt: Date.now() } });
          notify({ icon: '✖', title: `${b.customer.name} අලුත්වැඩියාව එපා කීවා`, body: 'වාහනය ආපසු දීමට සූදානම් කරන්න.', tone: 'primary', target: `job:${id}` });
          return;
        }
        patchProgress(id, { stage: 'repairing', decision: { approvedLineIds: current.lines.map((l) => l.id), declinedLineIds: [], decidedAt: Date.now() } });
        notify({ icon: '✅', title: `${b.customer.name} අනුමත කළා`, body: current.lines.length ? `පේළි ${current.lines.length} ම අනුමතයි — අලුත්වැඩියාව අරඹන්න.` : 'අලුත්වැඩියාව අරඹන්න.', tone: 'success' });
      }, CUSTOMER_REPLY_MS + 1500);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later, notify, patchProgress]
  );

  const editDiagnosis = useCallback(
    (id: string, report: DiagnosisReport) => {
      const b = findBooking(id);
      if (b?.progress?.stage !== 'awaitingApproval') return false;
      patchProgress(id, { diagnosis: report });
      notify({ icon: '✏️', title: 'පරීක්ෂා වාර්තාව වෙනස් කළා', body: 'අයිතිකරුට යාවත්කාලීන කළ වාර්තාව පෙනේ.', tone: 'primary' });
      return true;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patchProgress]
  );

  const editExtraWork = useCallback(
    (id: string, extra: ExtraWorkRequest) => {
      const b = findBooking(id);
      const old = b?.progress?.extras?.find((e) => e.id === extra.id);
      if (!b?.progress || !old || old.decision) return false;
      patchProgress(id, { extras: b.progress.extras!.map((e) => (e.id === extra.id ? { ...e, ...extra, sentAt: e.sentAt, waitingSince: e.waitingSince } : e)) });
      notify({ icon: '✏️', title: 'අමතර වැඩ ඉල්ලීම වෙනස් කළා', body: 'අයිතිකරුට යාවත්කාලීන කළ ඉල්ලීම පෙනේ.', tone: 'primary' });
      return true;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patchProgress]
  );

  const editCheckIn = useCallback(
    (id: string, photos: string[]) => {
      const st = findBooking(id)?.progress?.stage;
      if (st !== 'diagnosing' && st !== 'received') return false;
      patchProgress(id, { checkInPhotos: photos });
      notify({ icon: '✏️', title: 'ලැබුණු ඡායාරූප වෙනස් කළා', body: 'අයිතිකරුට යාවත්කාලීන කළ ඡායාරූප පෙනේ.', tone: 'primary' });
      return true;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patchProgress]
  );

  const respondFit = useCallback(
    (id: string, fitId: string, accept: boolean, declineReason?: string) => {
      const b = findBooking(id);
      const r = b?.progress?.fitRequests?.find((x) => x.id === fitId);
      if (!b?.progress || !r || r.status !== 'requested') return;
      patchProgress(id, { fitRequests: b.progress.fitRequests!.map((x) => (x.id === fitId ? { ...x, status: accept ? ('accepted' as const) : ('declined' as const), decidedAt: Date.now(), declineReason: accept ? undefined : declineReason } : x)) });
      notify(accept ? { icon: '✅', title: 'ඉල්ලීම පිළිගත්තා', body: `${r.partName} සවි කිරීම — මිල අමතර වැඩ ඉල්ලීමක් ලෙස යවන්න.`, tone: 'success' } : { icon: '✖', title: 'ඉල්ලීම ප්‍රතික්ෂේප කළා', body: `${b.customer.name} ට හේතුව දැනුම් දුන්නා.`, tone: 'primary' });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patchProgress]
  );

  const confirmFitPart = useCallback(
    (id: string, fitId: string) => {
      const b = findBooking(id);
      const r = b?.progress?.fitRequests?.find((x) => x.id === fitId);
      if (!b?.progress || !r || r.partReceivedAt) return;
      patchProgress(id, { fitRequests: b.progress.fitRequests!.map((x) => (x.id === fitId ? { ...x, partReceivedAt: Date.now() } : x)) });
      notify({ icon: '📦', title: 'පාරිභෝගිකයාගේ කොටස ලැබුණා', body: `${r.partName} · ${b.customer.name} — සවි කිරීමට සූදානම්.`, tone: 'success' });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patchProgress]
  );

  const quoteCancel = useCallback(
    (id: string, input: { compensation: number; workDone: string }) => {
      const b = findBooking(id);
      const req = b?.progress?.cancelRequest;
      if (!b || !req || req.status !== 'requested') return false;
      const compensation = Math.max(0, Math.round(input.compensation));
      const quotedAt = Date.now();
      patchProgress(id, { cancelRequest: { ...req, status: 'quoted', compensation, workDone: input.workDone.trim() || undefined, quotedAt } });
      notify({ icon: '💰', title: 'වන්දි යෝජනාව යැවුවා', body: `${b.customer.name} ට රු. ${compensation.toLocaleString('en-US')} ක වන්දියක් දැනුම් දුන්නා.`, tone: 'primary' });
      // Simulated owner: a fair compensation is accepted (the job is cancelled and the garage rated), a very high one is turned down and the work goes on.
      later(() => {
        const cur = findBooking(id);
        const cr = cur?.progress?.cancelRequest;
        if (!cur || !cr || cr.status !== 'quoted' || cr.quotedAt !== quotedAt) return;
        if (compensation <= cur.price * 0.6) {
          const cancelled = { at: Date.now(), by: 'owner' as const, reason: cr.reason, note: cr.note, rating: 4, compensation, workDone: cr.workDone, feeNote: compensation ? `වන්දි රු. ${compensation.toLocaleString('en-US')} ඔබට ලැබේ.` : 'ගාස්තුවක් නැත.' };
          patchProgress(id, { cancelRequest: undefined, cancelled });
          setBookings((prev) => prev.map((x) => (x.id === id ? { ...x, status: 'cancelled' as const, cancelled } : x)));
          notify({ icon: '❌', title: `${cur.customer.name} රැකියාව අවලංගු කළා`, body: `වන්දිය රු. ${compensation.toLocaleString('en-US')} ක් පිළිගත්තා.`, tone: 'primary' });
        } else {
          patchProgress(id, { cancelRequest: undefined });
          notify({ icon: '↩️', title: `${cur.customer.name} ඉල්ලීම ඉවත් කළා`, body: 'වන්දිය වැඩි යැයි සලකා රැකියාව දිගටම කරගෙන යයි.', tone: 'primary' });
        }
      }, 8000);
      return true;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later, notify, patchProgress]
  );

  const requestExtraWork = useCallback(
    (id: string, extra: ExtraWorkRequest) => {
      const b = findBooking(id);
      if (!b?.progress || b.progress.stage !== 'repairing') return;
      patchProgress(id, { extras: [...(b.progress.extras ?? []), extra] });
      notify({ icon: '📨', title: 'අමතර වැඩ ඉල්ලීම යැව්වා', body: 'අයිතිකරු අනුමත කරන තුරු එම කොටස් ඇණවුම් කරන්න හෝ වැඩ කරන්න එපා.', tone: 'primary' });
      // Simulated owner: approves the extra lines (the owner app lets them pick).
      later(() => {
        const cur = findBooking(id);
        const x = cur?.progress?.extras?.find((e) => e.id === extra.id);
        // An owner the garage couldn't reach answers later (see holdExtraForOwner).
        if (!cur?.progress || !x || x.decision || x.waitingSince) return;
        const decision = { approvedLineIds: x.lines.map((l) => l.id), declinedLineIds: [], decidedAt: Date.now() };
        patchProgress(id, { extras: cur.progress.extras!.map((e) => (e.id === extra.id ? { ...e, decision } : e)) });
        notify({ icon: '✅', title: `${cur.customer.name} අමතර වැඩ අනුමත කළා`, body: x.lines.some((l) => l.kind === 'part' && l.source === 'order') ? 'දැන් එම කොටස් ඇණවුම් කරන්න.' : 'වැඩ කරගෙන යන්න.', tone: 'success', target: `job:${id}` });
      }, CUSTOMER_REPLY_MS + 1500);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later, notify, patchProgress]
  );

  const addJobUpdate = useCallback((id: string, text: string, photos?: string[]) => {
    const clean = text.trim();
    if (!clean && !photos?.length) return;
    const update = { id: 'u-' + Date.now(), at: Date.now(), text: clean, photos: photos?.length ? photos : undefined };
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, updates: [...(b.updates ?? []), update] } : b)));
  }, []);

  const patchExtra = useCallback(
    (id: string, extraId: string, change: (x: ExtraWorkRequest) => ExtraWorkRequest) => {
      const b = findBooking(id);
      if (!b?.progress?.extras?.some((e) => e.id === extraId && !e.decision)) return false;
      patchProgress(id, { extras: b.progress.extras.map((e) => (e.id === extraId ? change(e) : e)) });
      return true;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patchProgress]
  );

  const approveExtraByPhone = useCallback(
    (id: string, extraId: string, approvedLineIds: string[]) => {
      if (!patchExtra(id, extraId, (x) => decideExtraByPhone(x, approvedLineIds, Date.now()))) return;
      notify({ icon: '📞', title: 'දුරකථනයෙන් අනුමත කළ බව සටහන් කළා', body: 'අයිතිකරුටද මෙය යෙදුමේ පෙනේ. අනුමත පේළි පමණක් අය කෙරේ.', tone: 'success' });
    },
    [notify, patchExtra]
  );

  const agreeExtraInPerson = useCallback(
    (id: string, extraId: string, approvedLineIds: string[]) => {
      const now = Date.now();
      if (!patchExtra(id, extraId, (x) => ({ ...x, decision: { approvedLineIds, declinedLineIds: x.lines.filter((l) => !approvedLineIds.includes(l.id)).map((l) => l.id), decidedAt: now, via: 'inPerson' as const } }))) return;
      notify({ icon: '🤝', title: 'මුහුණට මුහුණ එකඟ වූ බව සටහන් කළා', body: 'අයිතිකරු බිල්පතේ මේවා පරීක්ෂා කර කේතය දෙයි. එකඟ වූ පේළි පමණක් අය කෙරේ.', tone: 'success' });
    },
    [notify, patchExtra]
  );

  const answerWarrantyClaim = useCallback(
    (id: string, answer: 'accepted' | 'rejected' | 'escalated') => {
      const b = findBooking(id);
      const claim = b?.progress?.warrantyClaim;
      if (!b?.progress || !claim || claim.status !== 'open') return;
      patchProgress(id, { warrantyClaim: { ...claim, status: answer } });
      notify(
        answer === 'accepted'
          ? { icon: '✅', title: 'වගකීම් ඉල්ලීම පිළිගත්තා', body: `${b.customer.name} ට නොමිලේ නැවත හදන බව දැනුම් දුන්නා.`, tone: 'success' }
          : answer === 'rejected'
            ? { icon: '✖', title: 'වගකීම් ඉල්ලීම ප්‍රතික්ෂේප කළා', body: `${b.customer.name} ට දැනුම් දුන්නා. ඔවුන්ට OnGarage Guarantee ඉල්ලීමක් කළ හැක.`, tone: 'primary' }
            : { icon: '⚖️', title: 'OnGarage වෙත යොමු කළා', body: 'OnGarage ඉල්ලීම විමසා තීරණය කරයි.', tone: 'primary' }
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patchProgress]
  );

  const holdExtraForOwner = useCallback(
    (id: string, extraId: string) => {
      if (!patchExtra(id, extraId, (x) => ({ ...x, waitingSince: x.waitingSince ?? Date.now() }))) return;
      notify({ icon: '⏳', title: 'අයිතිකරු එනතුරු රැඳී සිටී', body: 'රැඳී සිටීම නොමිලේයි — ගාස්තුවක් හෝ ප්‍රමාද දඩයක් නැත.', tone: 'primary' });
      // Simulated owner: calls back later and approves.
      later(() => {
        const cur = findBooking(id);
        const x = cur?.progress?.extras?.find((e) => e.id === extraId);
        if (!cur?.progress || !x || x.decision) return;
        const decision = { approvedLineIds: x.lines.map((l) => l.id), declinedLineIds: [], decidedAt: Date.now() };
        patchProgress(id, { extras: cur.progress.extras!.map((e) => (e.id === extraId ? { ...e, decision } : e)) });
        notify({ icon: '✅', title: `${cur.customer.name} අමතර වැඩ අනුමත කළා`, body: 'වැඩ කරගෙන යන්න.', tone: 'success', target: `job:${id}` });
      }, CUSTOMER_REPLY_MS * 4);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later, notify, patchExtra, patchProgress]
  );

  const deferExtraWork = useCallback(
    (id: string, extraId: string) => {
      if (!patchExtra(id, extraId, (x) => deferExtra(x, Date.now()))) return;
      notify({ icon: '➡️', title: 'අමතර වැඩ පසුවට තැබුවා', body: 'එකඟ වූ වැඩ අවසන් කරන්න. අයිතිකරුට “පසුව කළ යුතු” ලෙස පෙනේ.', tone: 'primary' });
    },
    [notify, patchExtra]
  );

  const skipDiagnosis = useCallback(
    (id: string) => {
      const b = findBooking(id);
      if (!b?.progress || (b.progress.stage !== 'received' && b.progress.stage !== 'diagnosing')) return;
      patchProgress(id, { stage: 'repairing', diagnosisSkipped: true, workStartedAt: Date.now() });
      notify({ icon: '🔧', title: 'වැඩ ආරම්භයි', body: 'පරීක්ෂා වාර්තාවක් නොමැතිව එකඟ වූ වැඩ කරගෙන යයි. අවසන් වූ විට “අවසන්” ඔබන්න.', tone: 'primary' });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patchProgress]
  );

  const addWorkNote = useCallback(
    (id: string, note: ExtraWorkRequest) => {
      const b = findBooking(id);
      if (!b?.progress || b.progress.stage !== 'repairing') return;
      const answered: ExtraWorkRequest = { ...note, lines: [], noteOnly: true, decision: { approvedLineIds: [], declinedLineIds: [], decidedAt: Date.now(), via: 'app' } };
      patchProgress(id, { extras: [...(b.progress.extras ?? []), answered] });
      notify({ icon: '📋', title: 'වාර්තාව යැව්වා', body: 'අයිතිකරුට පණිවිඩයක් ලෙස ලැබේ. වැඩ දිගටම කරගෙන යන්න.', tone: 'primary' });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patchProgress]
  );

  const markReadyForHandover = useCallback(
    (id: string, report: HandoverReport) => {
      const b = findBooking(id);
      // An earlier balance this customer still owes this garage (an accepted new payment date) is written on the handover.
      const earlier = liveBookings.current
        .filter((x) => x.id !== id && x.customer.phone === b?.customer.phone && (x.progress?.payment?.balance ?? 0) > 0 && x.progress?.payment?.acceptedUntil)
        .reduce((sum, x) => sum + (x.progress?.payment?.balance ?? 0), 0);
      patchProgress(id, { stage: 'readyForHandover', handover: earlier > 0 ? { ...report, earlierBalance: earlier } : report, dispute: undefined });
      notify({ icon: '🔑', title: 'භාරදීමට සූදානම්', body: `${b?.customer.name ?? 'අයිතිකරු'} පරීක්ෂා කර ඔවුන්ගේ කේතය පෙන්වයි.`, tone: 'primary' });
      // Simulated owner: the battery job comes back once with a problem, to show the rework path.
      if (b?.title === 'Battery Replacement' && !ownerDisputes.current.has(id)) {
        ownerDisputes.current.add(id);
        later(() => {
          if (findBooking(id)?.progress?.stage !== 'readyForHandover') return;
          patchProgress(id, { stage: 'disputed', dispute: { id: `dp-${id}`, topic: 'quality', text: 'ඩෑෂ්බෝඩ් බැටරි ලයිට් එක තවමත් දැල්වෙනවා. ටර්මිනල් හරියට සවි කළාද?', raisedAt: Date.now(), status: 'open' } });
          notify({ icon: '⚠️', title: `${b.customer.name} ගැටලුවක් වාර්තා කළා`, body: 'නැවත පරීක්ෂා කර හදා භාර දෙන්න.', tone: 'danger', target: `job:${id}` });
        }, CUSTOMER_REPLY_MS);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later, notify, patchProgress]
  );

  const startRework = useCallback(
    (id: string) => {
      const b = findBooking(id);
      if (!b?.progress?.dispute) return;
      patchProgress(id, { stage: 'repairing', dispute: { ...b.progress.dispute, status: 'rework' } });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patchProgress]
  );

  // Simulated customer: confirms a record a little later, or says it is wrong. Only dev builds can ask for that, by typing "dispute" in the record's note.
  // With the backend these are the owner app's "හරි" and "වැරදියි".
  const asksDispute = (p: JobPayment) => __DEV__ && !!p.note?.toLowerCase().includes('dispute');
  const simulateCustomerAnswer = (id: string, b: Booking, sent: JobPayment) =>
    later(() => {
      const cur = findBooking(id)?.progress?.payment;
      if (!cur || cur.recordedAt !== sent.recordedAt) return;
      if (asksDispute(sent)) {
        patchProgress(id, { payment: { ...cur, confirm: 'disputed', decidedAt: Date.now() } });
        notify({ duringSos: b.source === 'sos', icon: '⚠️', title: 'ගෙවීම් සටහනට එකඟ නැත', body: `${b.customer.name} ඔබේ සටහන වැරදි බව කියයි.`, tone: 'danger' });
      } else if (cur.confirm === 'pending') patchProgress(id, { payment: { ...cur, confirm: 'confirmed', decidedAt: Date.now() } });
    }, CUSTOMER_REPLY_MS);

  /** A disputed record put right: it goes back to the customer to answer, a full payment too. */
  const correctPayment = useCallback(
    (id: string, input: { received: number; promisedAt?: number; note?: string }) => {
      const b = findBooking(id);
      const old = b?.progress?.payment;
      if (!b || old?.confirm !== 'disputed') return false;
      const payment: JobPayment = { ...makePayment(old.total, input.received, input), confirm: 'pending', corrected: true, firstPromisedAt: old.firstPromisedAt, missedCount: old.missedCount, installments: old.installments };
      patchProgress(id, { payment });
      notify({ duringSos: b.source === 'sos', icon: '📝', title: 'නිවැරදි සටහන යැව්වා', body: `${b.customer.name}ගේ තහවුරු කිරීම බලාපොරොත්තුවෙන්.`, tone: 'primary' });
      simulateCustomerAnswer(id, b, payment);
      return true;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later, notify, patchProgress]
  );

  // Simulated owner: rates the job on the four dimensions a little later (owner app: RatingSheet).
  const simulateJobRating = (id: string, b: Booking) =>
    later(() => {
      const reworked = !!b.progress?.dispute;
      const d = reworked ? { quality: 4, pricing: 5, onTime: 3, communication: 4 } : { quality: 5, pricing: 5, onTime: 5, communication: 4 };
      const stars = Math.round(((d.quality * 0.4 + d.pricing * 0.25 + d.onTime * 0.2 + d.communication * 0.15) * 10)) / 10;
      setReviews((prev) => [
        {
          id: `r-${id}`,
          customer: b.customer.name,
          rating: stars,
          dimensions: d,
          text: reworked ? 'පළමු වතාවේ හරි ගියේ නැහැ, හැබැයි ඉක්මනින් නැවත හදලා දුන්නා.' : 'කියපු විදියටම කළා, පරීක්ෂා වාර්තාව පැහැදිලියි.',
          at: Date.now(),
        },
        ...prev,
      ]);
      notify({ icon: '⭐', title: `${b.customer.name} ඔබව ශ්‍රේණිගත කළා`, body: `★${stars} · “සමාලෝචන” හි පිළිතුරු දෙන්න.`, tone: 'primary' });
    }, CUSTOMER_REPLY_MS);

  const recordPayment = useCallback(
    (id: string, input: { received: number; promisedAt?: number; note?: string }) => {
      const b = findBooking(id);
      if (!b?.progress || b.progress.stage !== 'closed' || b.progress.payment) return false;
      const total = b.progress.handover?.bill.total ?? b.price + (b.partsCost ?? 0);
      const payment = makePayment(total, input.received, input);
      patchProgress(id, { payment });
      setPayPromptId(null);
      notify(
        payment.status === 'paid'
          ? { duringSos: b.source === 'sos', icon: '💰', title: 'ගෙවීම සටහන් කළා', body: `රු. ${total.toLocaleString('en-US')} සම්පූර්ණයි.`, tone: 'success' }
          : { duringSos: b.source === 'sos', icon: '📝', title: 'ඉතිරි මුදල සටහන් කළා', body: `${b.customer.name} ඉතිරි රු. ${payment.balance.toLocaleString('en-US')} ක් පොරොන්දු දිනයට ගෙවිය යුතුයි.`, tone: 'primary' }
      );
      if (payment.status === 'partial' || asksDispute(payment)) simulateCustomerAnswer(id, b, payment);
      if (b.progress.sosFees && !b.progress.sosFees.refused) simulateJobRating(id, b);
      return true;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later, notify, patchProgress]
  );
  const dismissPayPrompt = useCallback(() => setPayPromptId(null), []);

  const customerRecord = useCallback(
    (c: Customer): CustomerRecord => {
      const h = CUSTOMER_HISTORY[c.phone];
      const mine = bookings.filter((b) => b.customer.phone === c.phone);
      return summarizeCustomer(
        [...(h?.ratings ?? []), ...mine.flatMap((b) => (b.progress?.customerRating ? [b.progress.customerRating] : []))],
        [...(h?.payments ?? []), ...mine.map((b) => b.progress?.payment)]
      );
    },
    [bookings]
  );

  const rateCustomer = useCallback(
    (id: string, input: { stars: number; tags: CustomerTag[]; note?: string }) => {
      const b = findBooking(id);
      if (!b?.progress || !canRateCustomer(b.progress)) return false;
      const rating: CustomerRating = { id: `cr-${id}`, jobId: id, garage: live.current.profile.name, stars: Math.min(5, Math.max(1, Math.round(input.stars))), tags: input.tags, note: input.note?.trim() || undefined, at: Date.now() };
      patchProgress(id, { customerRating: rating });
      notify({ icon: '⭐', title: 'පාරිභෝගිකයා ශ්‍රේණිගත කළා', body: `${b.customer.name} · ★${rating.stars} — එය අනෙක් ගරාජවලට පෙනෙන වාර්තාවට එක් වේ.`, tone: 'success' });
      // Simulated customer: answers a low rating.
      if (rating.stars <= 2)
        later(() => {
          const cur = findBooking(id)?.progress?.customerRating;
          if (cur && !cur.reply) patchProgress(id, { customerRating: { ...cur, reply: { text: 'ඉක්මනින් ගෙවන්නම්, ප්‍රමාද වීම ගැන කණගාටුයි.', at: Date.now() } } });
        }, CUSTOMER_REPLY_MS);
      return true;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later, notify, patchProgress]
  );

  const collectPaymentOn = useCallback(
    (id: string, amount: number, nextAt?: number) => {
      const b = findBooking(id);
      const pay = b?.progress?.payment;
      if (!b?.progress || !pay || pay.balance <= 0) return;
      const next = collectPayment(pay, amount, { nextAt });
      patchProgress(id, { payment: next, ...(next.balance <= 0 && b.progress.customerRating ? { customerRating: settleCustomerRating(b.progress.customerRating) } : {}) });
      notify(
        next.balance <= 0
          ? { icon: '💰', title: 'ඉතිරි ගෙවීම ලැබුණා', body: `${b.customer.name} සම්පූර්ණයෙන් ගෙවා අවසන්.`, tone: 'success' }
          : { icon: '📝', title: 'ගෙවීමක් සටහන් කළා', body: `ඉතිරි රු. ${next.balance.toLocaleString('en-US')} ක් ${dayText(next.promisedAt ?? Date.now())} දිනට.`, tone: 'primary' }
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patchProgress]
  );

  const markPaymentMissed = useCallback(
    (id: string) => {
      const b = findBooking(id);
      const pay = b?.progress?.payment;
      if (!b?.progress || !pay || pay.balance <= 0 || pay.missedAt) return;
      patchProgress(id, { payment: markMissed(pay) });
      notify({ icon: '⏰', title: 'ගෙවුවේ නැති බව දැනුම් දුන්නා', body: `${b.customer.name} ට මතක් කර, ගෙවිය හැකි නව දිනයක් ඉල්ලුවා.`, tone: 'primary' });
      // Simulated customer: names a new day a little later.
      later(() => {
        const cur = findBooking(id)?.progress?.payment;
        if (cur?.missedAt) patchProgress(id, { payment: reschedulePayment(cur, promiseAt(3)) });
      }, CUSTOMER_REPLY_MS);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later, notify, patchProgress]
  );

  const answerPaymentNewDate = useCallback(
    (id: string, ok: boolean, reason?: string) => {
      const b = findBooking(id);
      const pay = b?.progress?.payment;
      if (!b?.progress || pay?.newDate !== 'pending') return;
      patchProgress(id, { payment: answerNewDateOn(pay, ok, { reason }) });
      notify(
        ok
          ? { icon: '🤝', title: 'නව දිනය පිළිගත්තා', body: `${b.customer.name} ට ${dayText(pay.promisedAt ?? Date.now())} දක්වා ඔබේ ගරාජයට පමණක් Booking කළ හැක.`, tone: 'success' }
          : { icon: '✖', title: 'නව දිනය ප්‍රතික්ෂේප කළා', body: `${b.customer.name} ට දැනුම් දුන්නා.`, tone: 'primary' }
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patchProgress]
  );

  const answerPaymentClaim = useCallback(
    (id: string, ok: boolean) => {
      const b = findBooking(id);
      const pay = b?.progress?.payment;
      if (!b?.progress || !pay?.claim || pay.claim.status !== 'pending') return;
      const after = answerClaim(pay, ok);
      patchProgress(id, { payment: after, ...(after.balance <= 0 && b.progress.customerRating ? { customerRating: settleCustomerRating(b.progress.customerRating) } : {}) });
      notify(ok ? { icon: '✅', title: 'ගෙවීම තහවුරු කළා', body: `${b.customer.name} ගේ ගෙවීම ලැබුණා.`, tone: 'success' } : { icon: '✖', title: 'ගෙවීම ලැබී නැති බව දැනුම් දුන්නා', body: `${b.customer.name} ට දැනුම් දුන්නා.`, tone: 'primary' });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notify, patchProgress]
  );

  // The bill goes to the customer; the customer opening it (simulated a few seconds later) is what lets the job be closed with their code.
  const markBillShared = useCallback(
    (id: string) => {
      patchProgress(id, { billSharedAt: Date.now(), billOpenedAt: undefined });
      later(() => {
        const cur = findBooking(id);
        const unconfirmed = !cur?.progress?.handoverConfirmedAt;
        patchProgress(id, { billOpenedAt: Date.now(), ...(unconfirmed ? { handoverConfirmedAt: Date.now(), handoverConfirmedVia: 'bill' as const } : {}) });
        const b = findBooking(id);
        if (b) notify({ icon: '👀', title: `${b.customer.name} බිල්පත විවෘත කළා`, body: 'දැන් ඔවුන්ගේ QR / කේතයෙන් රැකියාව අවසන් කළ හැක.', tone: 'success' });
      }, 6000);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later, notify, patchProgress]
  );

  const closeWorkshopJob = useCallback(
    (id: string) => {
      const b = findBooking(id);
      if (!b?.progress || b.progress.stage !== 'readyForHandover') return;
      const now = Date.now();
      const bill = b.progress.handover?.bill ?? workshopBill(b.price, b.progress, b.partsCost);
      const refused = !!b.progress.sosFees?.refused;
      setBookings((prev) =>
        prev.map((x) =>
          x.id === id && x.progress
            ? {
                ...x,
                // Labour is the garage's earnings; parts are billed to the owner separately.
                price: bill.labour + (bill.fees ?? 0),
                partsCost: bill.parts,
                status: 'completed',
                completedAt: now,
                progress: {
                  ...x.progress,
                  stage: 'closed',
                  closedAt: now,
                  warrantyUntil: refused ? undefined : warrantyEnd(now, x.warrantyMonths ?? DEFAULT_WARRANTY_MONTHS),
                  dispute: x.progress.dispute ? { ...x.progress.dispute, status: 'resolved' } : undefined,
                },
              }
            : x
        )
      );
      flyTo('done');
      // Handed over is not the same as paid: ask what the customer actually paid.
      // (A job from an SOS asks it on its own page.)
      if (!b.progress.sosFees) setPayPromptId(id);
      notify({ icon: '🎉', title: 'රැකියාව අවසන්', body: refused ? `${b.customer.name} කේතයෙන් තහවුරු කළා.` : `${b.customer.name} කේතයෙන් තහවුරු කළා · මාස ${b.warrantyMonths ?? DEFAULT_WARRANTY_MONTHS} වගකීම ආරම්භ විය.`, tone: 'success' });
      if (refused) return;
      // (A job from an SOS is rated once its payment is recorded.)
      if (!b.progress.sosFees) simulateJobRating(id, b);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [later, notify]
  );

  const addWalkIn = useCallback(
    (i: { name: string; phone: string; plate: string; vehicleName: string; categoryId: string; at: number; price: number }) => {
      const id = `walkin-${Date.now()}`;
      const g = live.current.profile;
      const job: JobDetails = {
        id,
        categoryId: i.categoryId,
        description: 'ගරාජය විසින් සටහන් කළ වෙන් කිරීම',
        customer: { name: i.name, phone: i.phone },
        vehicle: { name: i.vehicleName || i.plate, plate: i.plate, type: 'Car' },
        sparePart: 'GarageChoice',
        doorstep: false,
        location: { address: g.address, coords: g.coords },
        distanceKm: 0,
      };
      setBookings((prev) => [bookingFrom(job, 'direct', i.at, i.price), ...prev]);
      notify({ icon: '📅', title: 'වෙන් කිරීම සටහන් කළා', body: `${i.name} · ${i.plate}`, tone: 'success' });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const [offers, setOffers] = useState<GarageOffer[]>([
    { id: 'o1', title: 'පළමු සේවාවට 10% වට්ටම', note: 'නව ගනුදෙනුකරුවන්ට', percent: 10, on: true },
    { id: 'o2', title: 'A/C පරීක්ෂාවට 15% වට්ටම', note: 'මාර්තු මාසය', percent: 15, on: false },
  ]);
  const [packages, setPackages] = useState<ServicePackage[]>([]);
  const addOffer = useCallback((o: Omit<GarageOffer, 'id' | 'on'>) => setOffers((p) => [{ ...o, id: `o-${Date.now()}`, on: true }, ...p]), []);
  const addPackage = useCallback((x: Omit<ServicePackage, 'id' | 'on'>) => setPackages((p) => [{ ...x, id: `pk-${Date.now()}`, on: true }, ...p]), []);
  const toggleOffer = useCallback((id: string, on: boolean) => setOffers((p) => p.map((o) => (o.id === id ? { ...o, on } : o))), []);
  const togglePackage = useCallback((id: string, on: boolean) => setPackages((p) => p.map((o) => (o.id === id ? { ...o, on } : o))), []);
  const removeOffer = useCallback((id: string) => setOffers((p) => p.filter((o) => o.id !== id)), []);
  const removePackage = useCallback((id: string) => setPackages((p) => p.filter((o) => o.id !== id)), []);
  const assignTech = useCallback((id: string, memberId: string) => setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, assignedTechId: memberId } : b))), []);

  const rating = useMemo(() => {
    const count = RATING_HISTORY.count + reviews.length;
    const sum = RATING_HISTORY.sum + reviews.reduce((s, r) => s + r.rating, 0);
    return { average: Number((sum / count).toFixed(1)), count };
  }, [reviews]);

  // ---------- Trust score and level (shared rules; a backend would compute these) ----------
  const trust = useMemo(() => {
    const ratings = Object.fromEntries(
      (Object.keys(TRUST_HISTORY.ratings) as (keyof typeof TRUST_HISTORY.ratings)[]).map((k) => {
        const rated = reviews.filter((r) => r.dimensions);
        return [k, { sum: TRUST_HISTORY.ratings[k].sum + rated.reduce((s, r) => s + r.dimensions![k], 0), count: TRUST_HISTORY.ratings[k].count + rated.length }];
      })
    ) as Parameters<typeof computeTrustScore>[0]['ratings'];
    const closed = bookings.filter((b) => b.status === 'completed');
    return computeTrustScore({
      ratings,
      // A job the owner cancelled is not the garage's failure: it does not count against its completion rate.
      jobsAccepted: TRUST_HISTORY.jobsAccepted + bookings.filter((b) => b.status !== 'cancelled').length,
      jobsClosed: TRUST_HISTORY.jobsClosed + closed.length,
      // A problem the owner reported that needed rework counts against the garage.
      disputes: TRUST_HISTORY.disputes + bookings.filter((b) => b.progress?.dispute).length,
      onTimeJobs: TRUST_HISTORY.onTimeJobs + closed.filter((b) => !b.progress?.dispute).length,
    });
  }, [reviews, bookings]);
  // The garage's subscription (a plan is a requirement for a Premier invitation).
  const [subscription, setSubscription] = useState<{ plan: SubscriptionPlan; since: number } | null>(null);
  const levelStats: LevelStats = useMemo(
    () => ({
      documents: TRUST_HISTORY.documents,
      closedJobs: TRUST_HISTORY.jobsClosed + bookings.filter((b) => b.status === 'completed').length,
      score: trust.score,
      disputeRate: trust.disputeRate,
      monthsOnApp: TRUST_HISTORY.monthsOnApp,
      subscribed: TRUST_HISTORY.subscribed || !!subscription,
    }),
    [trust, bookings, subscription]
  );
  const earnedLevel = useMemo(() => currentLevel(levelStats), [levelStats]);
  // When the numbers drop below the held level, a grace period starts (and ends if they recover).
  const [belowSince, setBelowSince] = useState<number | undefined>(undefined);
  const heldIndex = LEVELS.findIndex((l) => l.id === TRUST_HISTORY.heldLevel);
  const below = LEVELS.findIndex((l) => l.id === earnedLevel.id) < heldIndex;
  useEffect(() => {
    if (below && belowSince === undefined) {
      setBelowSince(Date.now());
      notify({ icon: '⚠️', title: 'ඔබගේ මට්ටම අවදානමේ', body: 'අවශ්‍යතාවලට වඩා පහළ ගියා — නැවත ළඟා වීමට දින 30ක්. “Profile” ටැබය බලන්න.', tone: 'danger' });
    }
    if (!below && belowSince !== undefined) setBelowSince(undefined);
  }, [below, belowSince, notify]);
  const { level: levelId, graceDaysLeft } = effectiveLevel(TRUST_HISTORY.heldLevel, earnedLevel.id, belowSince, Date.now());
  const level = LEVELS.find((l) => l.id === levelId)!;
  const features = useMemo(() => entitlementsFor(level.id), [level.id]);
  const has = useCallback((f: Feature) => features.has(f), [features]);

  // ---------- Fair share and subscription ----------
  const fairnessReasons = useMemo(() => fairnessFlags(FAIRNESS_SEED.stats, (id) => categoryInfo(id).name), []);
  const limitFrom = fairnessReasons.length ? FAIRNESS_SEED.flaggedAt + FAIRNESS.graceDays * 24 * HOUR : undefined;
  const recommendedPlan = planFor(FAIRNESS_SEED.stats.avgMonthlyEarnings);
  const intakeOn = useCallback(
    (day: number) =>
      computeIntake({
        limited: limitFrom !== undefined && Date.now() >= limitFrom,
        // Capacity: today's register; later days assume the whole team.
        mechanicsPresent: dayStart(day) === dayStart(Date.now()) && crew.confirmed ? crew.presentIds.length : team.length,
        // New work on that day (SOS is never limited: it's an emergency).
        todaysJobValues: bookings.filter((b) => b.source !== 'sos' && !b.fromSos && b.status !== 'cancelled' && dayStart(b.scheduledAt) === dayStart(day)).map((b) => b.price),
        planMultiplier: subscription?.plan.intakeMultiplier,
      }),
    [limitFrom, crew, team, bookings, subscription]
  );
  intakeRef.current = intakeOn;
  const subscribe = useCallback(
    (id: SubscriptionPlanId) => {
      const plan = PLANS.find((p) => p.id === id)!;
      setSubscription({ plan, since: Date.now() });
      notify({ icon: '⭐', title: `${plan.name} දායකත්වය ආරම්භ විය`, body: `මසකට රු. ${plan.fee.toLocaleString()} · ඔබ දිනූ වැඩ ගාස්තුව මෙන් 5 ගුණයකට අඩු නම් වෙනස ආපසු ලැබේ.`, tone: 'success' });
    },
    [notify]
  );
  const cancelSubscription = useCallback(() => {
    setSubscription(null);
    notify({ icon: '↩️', title: 'දායකත්වය අවලංගු කළා', body: 'මාසය අවසානය දක්වා ප්‍රතිලාභ ලැබේ.', tone: 'primary' });
  }, [notify]);
  const monthWon = useMemo(() => {
    const m = new Date();
    return FAIRNESS_SEED.monthWonBefore + bookings.filter((b) => b.source !== 'sos' && !b.fromSos && b.status !== 'cancelled' && new Date(b.scheduledAt).getMonth() === m.getMonth()).reduce((s, b) => s + b.price, 0);
  }, [bookings]);
  const valueCheck = subscription ? valueGuarantee(subscription.plan.fee, monthWon) : null;
  const rising = isRisingGarage({ monthsOnApp: TRUST_HISTORY.monthsOnApp, score: trust.score, closedJobs: levelStats.closedJobs });
  const headStartUntil = useCallback(
    (job: FeedJob) => {
      const until = job.postedAt + RISING_HEAD_START_MIN * MIN;
      return rising || until <= Date.now() ? undefined : until;
    },
    [rising]
  );

  const value: GarageState = {
    profile,
    isOpen,
    sosOn,
    team,
    crew,
    sosBlocked,
    requests,
    dispatch: dispatches.find((d) => d.id === openId) ?? null,
    activeJobs: dispatches.filter(isCommitted),
    feed,
    directs,
    bids,
    bookings,
    reviews,
    rating,
    trust,
    levelStats,
    level,
    earnedLevel,
    graceDaysLeft,
    has,
    fairnessReasons,
    limitFrom,
    intakeOn,
    headStartUntil,
    subscription,
    recommendedPlan,
    subscribe,
    cancelSubscription,
    monthWon,
    valueCheck,
    notice,
    notify,
    addPartsCost,
    toggleOpen,
    closing,
    cancelClose,
    closeGarage,
    setSosOn,
    toggleService,
    setCoverage,
    setSosVehicles,
    setSellsParts,
    setGaragePhoto,
    setHourlyRate,
    addMember,
    removeMember,
    confirmAttendance,
    setPresent,
    setOnBreak,
    replyReview,
    declineRequest,
    goneRequests,
    undoDecline,
    openDispatch,
    resumeDispatch,
    leaveDispatch,
    setStage,
    sendSosEstimate, withdrawSosPrice,
    assignCrew,
    assignOwnSelf,
    hasTeam: !solo,
    setOwnerOnly,
    setRepair,
    completeRepair,
    cannotDoJob,
    sendSosMove,
    withdrawSosMove,
    startMovePhotos,
    setMovePhoto,
    sendMovePhotos,
    backToRepair,
    confirmQrScan,
    closeDispatch,
    acknowledgeOwnerCancel,
    dropAccepted,
    payPromptId,
    recordPayment,
    correctPayment,
    dismissPayPrompt,
    inquiries,
    customerRecord,
    rateCustomer,
    collectPayment: collectPaymentOn,
    markPaymentMissed,
    answerPaymentClaim,
    answerPaymentNewDate,
    approveRepairPrice,
    approveRepairPriceFor,
    takeOverDispatch,
    sosDraft,
    keepSosDraft,
    placeBid,
    withdrawBid,
    answerDirect,
    declineDirect,
    responseMinutes: answerMins.length ? answerMins.reduce((a, b) => a + b, 0) / answerMins.length : null,
    responseCount: answerMins.length,
    shareLocation,
    receiveVehicle,
    arriveSosJob,
    releaseSosJob,
    sosJobId,
    setSosJobId,
    sendDiagnosis,
    editDiagnosis,
    editExtraWork,
    editCheckIn,
    respondFit,
    confirmFitPart,
    quoteCancel,
    requestExtraWork,
    addJobUpdate,
    approveExtraByPhone,
    agreeExtraInPerson,
    answerWarrantyClaim,
    holdExtraForOwner,
    deferExtraWork,
    skipDiagnosis,
    addWorkNote,
    markReadyForHandover,
    startRework,
    closeWorkshopJob,
    markBillShared,
    assignTech,
    updateProfile,
    offers,
    packages,
    addOffer,
    addPackage,
    toggleOffer,
    togglePackage,
    removeOffer,
    removePackage,
    addWalkIn,
    dismissNotice,
    noticesWaiting: Math.max(0, visibleNotices.length - 1),
  };

  return <GarageContext.Provider value={value}>{children}</GarageContext.Provider>;
};

export const useGarage = () => {
  const ctx = useContext(GarageContext);
  if (!ctx) throw new Error('useGarage must be used inside GarageProvider');
  return ctx;
};
