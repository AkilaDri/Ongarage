import type { Notice } from '@ongarage/shared';

// The notices waiting to be shown, one at a time. The first is the one on screen; it is never changed while it is up.
const MAX_WAITING = 3;

const same = (a: Notice, b: Notice) => a.title === b.title && a.body === b.body && a.target === b.target;
/** Several of one kind about one thing (messages from one customer) wait as a single notice with a count. */
const mergeable = (a: Notice, b: Notice) => !!b.target && a.target === b.target && a.icon === b.icon && a.title === b.title;

export const enqueueNotice = (queue: Notice[], next: Notice): Notice[] => {
  if (queue.some((n) => same(n, next))) return queue;
  if (!queue.length) return [next];
  const [shown, ...waiting] = queue;
  const i = waiting.findIndex((n) => mergeable(n, next));
  if (i >= 0) return [shown, ...waiting.map((n, j) => (j === i ? { ...next, count: (n.count ?? 1) + 1 } : n))];
  // An urgent (danger) notice goes ahead of the ordinary ones, behind earlier urgent ones.
  const at = next.tone === 'danger' ? waiting.filter((n) => n.tone === 'danger').length : waiting.length;
  const list = [...waiting.slice(0, at), next, ...waiting.slice(at)];
  if (list.length > MAX_WAITING) {
    const drop = list.findIndex((n) => n.tone !== 'danger');
    list.splice(drop >= 0 ? drop : 0, 1);
  }
  return [shown, ...list];
};

/** Removes one notice by id. Several toasts can show the same one (a sheet has its own), so a second call does nothing. */
export const removeNotice = (queue: Notice[], id: number): Notice[] => (queue.some((n) => n.id === id) ? queue.filter((n) => n.id !== id) : queue);
