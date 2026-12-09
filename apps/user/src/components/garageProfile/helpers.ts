/** How many lines the garage's service tags make (they scroll sideways together). */
export const SERVICE_TAG_ROWS = 4;
export const AVATAR_COLORS = ['#0e2a5c', '#0e9f6e', '#e5483d', '#8b5cf6', '#f59e0b', '#0891b2', '#db2777'];
export const avatarColor = (id: string) => AVATAR_COLORS[[...id].reduce((n, ch) => n + ch.charCodeAt(0), 0) % AVATAR_COLORS.length];
export const initialsOf = (name: string) =>
  (name.match(/[A-Za-z0-9]+/g) ?? [name]).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '🛠';
/** A review card in the overview's sideways rail: about 80% of the screen so the next one peeks in. */
export const REVIEW_CARD_W = 290;
export const offerEnds = (days: number) => (days <= 1 ? 'අද දක්වා' : `තව දින ${days}ක් ඉතිරියි`);
