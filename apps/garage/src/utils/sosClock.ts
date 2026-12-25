/** From this many minutes the waiting time turns red. */
const LONG_WAIT_MIN = 5;

/** How long the person has been waiting. A request has no time limit: it stays until a garage accepts it or they cancel. */
export const sosWaiting = (requestedAt: number, now: number) => {
  const min = Math.max(0, Math.floor((now - requestedAt) / 60000));
  return { text: min < 1 ? 'දැන් ආවා' : `මිනි. ${min}ක් බලාසිටී`, long: min >= LONG_WAIT_MIN };
};
