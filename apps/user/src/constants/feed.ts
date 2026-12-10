/** How long an On Feed post stays open. Development builds use minutes, so the end of a post can be seen and tried. */
export const FEED_OPEN_DAYS = 7;
export const FEED_OPEN_MS = __DEV__ ? 3 * 60000 : FEED_OPEN_DAYS * 86400000;
