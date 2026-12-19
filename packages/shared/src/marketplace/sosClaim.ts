// Garage accepting an SOS request (the claim rule for the SOS dispatch). One first-come, first-served rule:
// the first garage to accept a request holds it, and the claim is final. A garage may accept again (for example
// after the request went back to its inbox), but no other garage can take a request that is already held.
// No price or call-out fee is asked for at this point: whoever accepts first goes.

/** Who holds an SOS request, and when they accepted it. */
export type SosClaim = { garageId: string; at: number };

/** Claims keyed by request id. */
export type SosClaims = Record<string, SosClaim>;

/** Why a claim was refused: another garage holds it, or the request / garage is unknown (blank id). */
export type SosClaimRefusal = 'taken' | 'unknown';

export type SosClaimResult =
  | { ok: true; claims: SosClaims }
  | { ok: false; by: string | null; reason: SosClaimRefusal };

/** The garage holding a request, or undefined when nobody has accepted it. */
export const claimedBy = (claims: SosClaims, requestId: string): string | undefined => claims[requestId]?.garageId;

/** Whether this garage holds the request. */
export const isTakenBy = (claims: SosClaims, requestId: string, garageId: string): boolean => claimedBy(claims, requestId) === garageId;

/**
 * Try to accept a request for a garage. Unclaimed: the garage gets it. Already held by the same garage: ok, nothing changes.
 * Held by another garage: refused with the winner's id. Blank ids are refused. A refusal never changes the record;
 * a success returns a new record and leaves the input untouched.
 */
export const claimSos = (claims: SosClaims, requestId: string, garageId: string, at: number): SosClaimResult => {
  if (!requestId?.trim() || !garageId?.trim()) return { ok: false, by: null, reason: 'unknown' };
  const holder = claimedBy(claims, requestId);
  if (holder === undefined) return { ok: true, claims: { ...claims, [requestId]: { garageId, at } } };
  if (holder === garageId) return { ok: true, claims };
  return { ok: false, by: holder, reason: 'taken' };
};

/** Gives a request back: when the garage returns it to the inbox, nobody holds it any more. */
export const releaseSos = (claims: SosClaims, requestId: string, garageId: string): SosClaims => {
  if (claims[requestId]?.garageId !== garageId) return claims;
  const next = { ...claims };
  delete next[requestId];
  return next;
};
