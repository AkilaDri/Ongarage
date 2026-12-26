import type { BreakdownId, LatLng, PartsFitting, PickedLocation, Vehicle, VoiceNote, WorkshopProgress, JobCancellation, GarageReview, SosPrice, SosTow } from '@ongarage/shared';

// Garage-side views of the records the owner app creates. When a backend exists
// these are what the garage receives for each owner action.

export type Customer = {
  /** The customer's own id, when the booking carries one: the record is kept by it. Without one the phone number (its last nine digits) tells the customer. */
  id?: string;
  name: string;
  phone: string;
};

/** A customer's inquiry to this garage before booking it (from the garage's card in the owner app): it arrives as a chat the garage answers. */
export type GarageInquiry = { id: string; customer: Customer; vehicle: CustomerVehicle; categoryId: string; service?: string; text: string; at: number };
/** The vehicle as the owner registered it in their app: name, plate and type, plus registration, chassis and engine numbers, make, model, colour and insurance. */
export type CustomerVehicle = Pick<Vehicle, 'name' | 'plate' | 'type'> & Partial<Pick<Vehicle, 'registrationNo' | 'chassisNo' | 'engineNo' | 'make' | 'model' | 'color' | 'insuranceNo'>>;

/** An owner's SOS broadcast that reached this garage's coverage radius. */
export type SOSRequest = {
  id: string;
  customer: Customer;
  vehicle: CustomerVehicle;
  breakdownId: BreakdownId;
  note?: string;
  /** The owner's voice message and photos, both optional. */
  voice?: VoiceNote;
  photos?: string[];
  location: PickedLocation;
  distanceKm: number;
  /**
   * Call-out fee OnGarage approves for the technician: compensation for travelling
   * to the breakdown, paid even when no repair turns out to be needed. It grows when
   * the owner widens the search radius (farther travel). Not a platform fee.
   */
  calloutFee: number;
  requestedAt: number;
};

/** Mirrors the owner's SOS steps from the garage side. */
export type DispatchStage =
  | 'review'
  | 'quote'
  | 'awaitingCustomer'
  | 'techAccept'
  | 'assign'
  | 'enroute'
  | 'arrived'
  | 'repairing'
  | 'awaitingConfirm'
  | 'qr'
  | 'done';

export type Dispatch = {
  /** Same as request.id; one dispatch per SOS request. */
  id: string;
  request: SOSRequest;
  stage: DispatchStage;
  /** Estimated repair charge sent with the quote (on top of the call-out fee; 0 = decide after inspection). */
  quote?: { price: number; etaMin: number };
  /** The price sent to the owner after inspection (and, once approved, the agreed one). */
  price?: SosPrice;
  /** True once the owner approved `price`; the amount cannot be changed without asking again. */
  priceApproved?: boolean;
  /** A changed price waiting for the owner; until approved, `price` stands. */
  priceChange?: { price: SosPrice; status: 'pending' | 'rejected' };
  /** The owner's six-digit closing code, set when the work is finished. */
  closeCode?: string;
  /** Final repair charge, settled after inspection. needed=false: call-out fee only. */
  repair?: { amount: number; needed: boolean };
  /** The customer turned the repair estimate down: only the call-out fee is paid (platform rule). */
  estimateDeclined?: boolean;
  /** After the inspection the garage said it cannot do this job (the reason): only the call-out fee is paid. */
  cannotDo?: string;
  /** The owner cancelled while the technician was on the way: the call-out fee is still paid (owner cancel rule, sosCancel.ts). */
  ownerCancelled?: { fee: number; at: number };
  mechanicId?: string;
  /** A service van, or 'own' when the mechanic rides their own bike/vehicle. */
  vanId?: string;
  startedAt: number;
  /** When the van left the garage; drives the trip progress. */
  enrouteAt?: number;
  /**
   * 'app': the technician runs the field steps from the technician app and this
   * screen is a live view; 'manual': the garage records them (no app, or taken over).
   */
  techMode?: 'app' | 'manual';
  /** A final repair charge above the quote waits for the manager. */
  priceApproval?: { amount: number; status: 'pending' | 'approved' | 'rejected'; /** When the technician asked (for how long the customer has waited). */ askedAt?: number };
  /**
   * Taking the vehicle to the garage: the plan and where it stands. asked (the owner has not answered), paying (a tow
   * contact is being paid), waiting (a tow truck is coming), photos (the condition before it moves), ready (to the code).
   */
  move?: { tow: SosTow; state: 'asked' | 'paying' | 'waiting' | 'photos' | 'ready'; photos: string[] };
  /** Where the OnMart part in the approved price stands. */
  partState?: 'coming' | 'arrived' | 'unavailable';
};

/** What an owner describes for a repair, however it reaches the garage. */
export type JobDetails = {
  id: string;
  categoryId: string;
  /** The sub-service the owner picked (for the Service category: Full Service, Oil Change, a fluid…). */
  service?: string;
  description: string;
  buddySummary?: string;
  customer: Customer;
  vehicle: CustomerVehicle;
  sparePart: 'Genuine' | 'OEM' | 'Recon' | 'GarageChoice';
  doorstep: boolean;
  location: PickedLocation;
  distanceKm: number;
  photos?: string[];
  voiceNotes?: VoiceNote[];
  /** Parts Fitting jobs: the part to fit and who supplies it. */
  fitting?: PartsFitting;
};

/**
 * An owner booked this garage directly from a service category (owner app:
 * ServiceBrowseScreen) instead of asking for bids. Only this garage sees it; it
 * must answer before respondBy or the owner is free to pick another garage.
 */
export type DirectRequest = JobDetails & {
  /** The sub-service the owner picked in the category, if any. */
  service?: string;
  requestedAt: number;
  /** The slot the owner picked. */
  preferredAt: number;
  respondBy: number;
  /** 'proposed': the garage offered another time and waits for the owner. */
  status: 'new' | 'proposed';
  proposal?: { at: number; estimate: number; note: string };
};

/** A repair job an owner posted for bidding (owner app: PostJobScreen). */
export type FeedJob = JobDetails & {
  id: string;
  categoryId: string;
  description: string;
  buddySummary?: string;
  customer: Customer;
  vehicle: CustomerVehicle;
  sparePart: 'Genuine' | 'OEM' | 'Recon' | 'GarageChoice';
  doorstep: boolean;
  biddingHours: number;
  postedAt: number;
  location: PickedLocation;
  distanceKm: number;
  /** Bids from other garages so far. */
  otherBids: number;
  /** The owner posted this job again after its bidding ran out with no bid chosen: the same job, on offer once more. */
  republished?: boolean;
};

export type BidStatus = 'pending' | 'won' | 'lost' | 'withdrawn';

/** This garage's bid; the owner sees it as a shared `Bid`. */
export type MyBid = {
  id: string;
  jobId: string;
  /** Snapshot of the job when bid on (a won job leaves the feed). */
  job: FeedJob;
  /** The total the owner pays: the work plus the travel fee. */
  price: number;
  /** Travel compensation for a far job, included in `price`. */
  travelFee?: number;
  warrantyMonths: number;
  estHours: number;
  note: string;
  submittedAt: number;
  status: BidStatus;
  /** When the bid was lost: the garage that won the job, its price and terms (the record the garage sees). */
  outcome?: { garageName: string; price: number; warrantyMonths: number; estHours: number };
};

export type BookingStatus = 'scheduled' | 'inProgress' | 'completed' | 'cancelled';

/** A detail the garage adds to a job's card while the work goes on (what was found, done or needed), with photos. */
export type JobUpdate = { id: string; at: number; text: string; photos?: string[] };

export type Booking = {
  id: string;
  source: 'bid' | 'sos' | 'direct';
  /** A garage job that came from an SOS (the vehicle was brought in): it does not count against the day's work limit. */
  fromSos?: boolean;
  title: string;
  icon: string;
  customer: Customer;
  vehicle: CustomerVehicle;
  address: string;
  coords: LatLng;
  doorstep: boolean;
  scheduledAt: number;
  price: number;
  status: BookingStatus;
  /** A far job's travel compensation, already included in `price` (see marketplace/travel.ts). */
  travelFee?: number;
  completedAt?: number;
  /** The owner cancelled this job: why they said, a note and how they rated the garage so far. */
  cancelled?: JobCancellation;
  rating?: number;
  /** SOS jobs: call-out fee only, no repair was needed. */
  calloutOnly?: boolean;
  /** SOS: the owner cancelled on the way, so only the call-out fee is due; it is income once received. */
  ownerCancelFee?: boolean;
  /** What the owner sent (photos, voice notes, description), kept so the booked job can be reviewed. */
  job?: JobDetails;
  /** The garage's note to the owner when it accepted. */
  note?: string;
  /**
   * Walk-in bookings (not doorstep): when the garage's address, map link and phone
   * were sent to the owner so they can find the garage and call on the way.
   */
  locationSharedAt?: number;
  /** Parts bought for this job, billed to the owner separately from price (labour). */
  partsCost?: number;
  /**
   * Bid and direct bookings: the workshop job — received → diagnosis → owner approval →
   * repair → handover → closed with the owner's code (see the shared WorkshopProgress).
   */
  progress?: WorkshopProgress;
  /** Warranty the garage gave (bid) or the default for direct bookings. */
  warrantyMonths?: number;
  /** Team member the manager assigned to do the work. */
  assignedTechId?: string;
  /** Details added to the job card as the work goes on, newest last. */
  updates?: JobUpdate[];
};

/** hasApp: linked to the technician app, so SOS field steps come from their phone. */
export type TeamMember = { id: string; name: string; role: string; phone: string; hasApp?: boolean; /** What the mechanic is good at (short tags shown on the Team page). */ skills?: string[] };

/** Who is at work today. SOS capacity comes only from a confirmed, same-day register. */
export type Attendance = {
  date: string;
  presentIds: string[];
  /** Present but briefly unavailable (lunch, an errand): can't be sent on a job. */
  breakIds: string[];
};
export type ServiceVan = { id: string; name: string; plate: string };

/** An owner's review of a code-closed job (shared contract), with your public reply. */
/** The owner's one-tap reasons under the stars (the owner app's tags); optional, only SOS reviews carry them. */
export type Review = GarageReview & { tags?: string[] };

/** A discount the garage publishes (percent off a service); only switched-on offers are shown to owners. */
export type GarageOffer = { id: string; title: string; note: string; percent: number; on: boolean };
/** A service package: a named set of services at one price. */
export type ServicePackage = { id: string; name: string; includes: string[]; price: number; on: boolean };

export type GarageProfile = {
  id: string;
  /** What the garage charges to come out to an SOS call; the SOS inbox falls back to 500 when it is not set. */
  calloutFee?: number;
  name: string;
  specialization: string;
  phone: string;
  address: string;
  coords: LatLng;
  openHours: string;
  /** Opening hours per weekday, index 0 = Sunday; `openHours` is the written summary of it. */
  weekHours?: { open: boolean; from: number; to: number }[];
  /** Vehicle types this garage serves (ids of VEHICLE_TYPES in constants/profileOptions.ts); unset = all. */
  vehicleTypes?: string[];
  /** The profile is live for owners. Set at once by the garage; there is no approval step yet. */
  published?: boolean;
  photos: string[];
  /** SERVICE_CATEGORIES ids this garage takes jobs for. */
  services: string[];
  coverageKm: number;
  /** SOS vehicle chips (sosVehicles.ts ids) this garage takes; empty or unset = every vehicle. */
  sosVehicleIds?: string[];
  /** The garage also sells parts in OnMart (a Garage · Parts business); its shop tools are in the OnMart Shop app. */
  sellsParts?: boolean;
  /** The garage's own photo (an image uri), shown on Home. */
  photo?: string;
  /** Labour rate per hour in rupees; 3000 where unset. */
  hourlyRate?: number;
  /** Facilities offered (FACILITIES ids in constants/profileOptions.ts). */
  facilities?: string[];
  /** Vehicle makes served (VEHICLE_MAKES in constants/profileOptions.ts). */
  makes?: string[];
  /** Certificates and training the garage holds. */
  certificates?: { id: string; title: string; year?: string }[];
};

export type { Notice } from '@ongarage/shared';
