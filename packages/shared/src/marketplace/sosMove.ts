// Taking the vehicle from an SOS to the garage: how it can move, what that costs, and when it is paid. The call-out fee
// and the garage's own tow go on the repair bill at the end; an independent tow service is paid by the owner at once;
// an OnGarage tow is paid to its operator under the towing rules. Nothing is paid to the garage at the roadside.

/** The technician drives it, the garage's own tow truck, a tow service the garage knows, or an OnGarage tow. */
export type SosMove = 'drive' | 'ownTow' | 'contactTow' | 'onGarage';

/** Only a garage can take the vehicle in: a mobile technician without one answers "cannot do" instead, and the customer picks another technician or towing. */
export const canTakeVehicleIn = (responder: 'garage' | 'technician'): boolean => responder === 'garage';

export type SosTow = { id: string; move: SosMove; fee: number; contactName?: string; contactPhone?: string };

/** What the move adds to the garage's repair bill (on top of the call-out fee). */
export const sosTowOnBill = (t: SosTow): number => (t.move === 'ownTow' ? t.fee : 0);

/** What the owner pays right away, to someone who is not the garage. */
export const sosTowNow = (t: SosTow): number => (t.move === 'contactTow' ? t.fee : 0);

/** Why the plan cannot be sent yet (null = it can). */
export const sosTowBlock = (t: SosTow): string | null => {
  if (t.move === 'ownTow') return t.fee > 0 ? null : 'ටෝ ගාස්තුව ඇතුළත් කරන්න';
  if (t.move !== 'contactTow') return null;
  if (!t.contactName?.trim()) return 'ටෝ සේවාවේ නම ලියන්න';
  if ((t.contactPhone?.replace(/\D/g, '').length ?? 0) < 9) return 'දුරකථන අංකය ලියන්න';
  return t.fee > 0 ? null : 'ඔවුන්ගේ මිල ඇතුළත් කරන්න';
};

/** Shown as an estimate only: the tow operator sets the real fee. */
export const ONGARAGE_TOW_ESTIMATE = 4500;

/** The sides photographed before the vehicle moves. */
export const SOS_CONDITION_SIDES = ['ඉදිරිපස', 'පිටුපස', 'වම', 'දකුණ'] as const;

const CATEGORY_FOR_BREAKDOWN: Record<string, string> = { mechanical: '1', battery: '11', tire: '6', fuel: '1', overheating: '1', accident: '8', lockout: '2' };

/** The service category of the garage job an SOS turns into. */
export const sosJobCategory = (breakdown: string | null | undefined): string => (breakdown && CATEGORY_FOR_BREAKDOWN[breakdown]) || '1';
