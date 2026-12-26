// The live SOS jobs, kept on the phone: Android may close the app at any moment (low memory, a long call), and the job must
// open again on the same step. Until there is a backend this copy is the only record of a running job.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SosPrice } from '@ongarage/shared';
import type { MoveDraft } from '../components/sos/SosMove';
import type { Booking, Dispatch } from '../types';

const KEY = 'og.garage.sosLive';
const VERSION = 1;
/** A job older than this is not put back: no roadside job runs for a day. */
const KEEP_MS = 24 * 60 * 60 * 1000;

/** What is typed but not sent yet. It belongs to one step of one job. */
export type SosDraft = { stage: Dispatch['stage']; price: SosPrice | null; moving: MoveDraft | null };

export type SosLive = {
  dispatches: Dispatch[];
  openId: string | null;
  drafts: Record<string, SosDraft>;
  /** The records of jobs whose last screen (payment) is still open. */
  bookings: Booking[];
};

let lastSaved = '';

export const saveSosLive = (live: SosLive): void => {
  const text = live.dispatches.length ? JSON.stringify({ v: VERSION, ...live }) : '';
  if (text === lastSaved) return;
  lastSaved = text;
  (text ? AsyncStorage.setItem(KEY, text) : AsyncStorage.removeItem(KEY)).catch(() => undefined);
};

/** The saved jobs, or null when there are none (or the copy cannot be read). */
export const loadSosLive = async (now: number): Promise<SosLive | null> => {
  try {
    const text = await AsyncStorage.getItem(KEY);
    if (!text) return null;
    lastSaved = text;
    const saved = JSON.parse(text) as Partial<SosLive> & { v?: number };
    if (saved.v !== VERSION || !Array.isArray(saved.dispatches)) return null;
    const dispatches = saved.dispatches.filter((d) => !!d?.id && !!d.request && now - d.startedAt < KEEP_MS);
    if (!dispatches.length) return null;
    const has = (id: string) => dispatches.some((d) => d.id === id);
    return {
      dispatches,
      openId: saved.openId && has(saved.openId) ? saved.openId : null,
      drafts: Object.fromEntries(Object.entries(saved.drafts ?? {}).filter(([id]) => has(id))),
      bookings: (saved.bookings ?? []).filter((b) => dispatches.some((d) => b.id === `b-${d.id}`)),
    };
  } catch {
    return null;
  }
};
