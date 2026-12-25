export const DAY_NAMES = ['ඉරි', 'සඳු', 'අඟ', 'බදා', 'බ්‍රහ', 'සිකු', 'සෙන'];

/** A day as the garage would say it: today, tomorrow, or the weekday. */
export const dayWord = (at: number, now = Date.now()) => {
  const is = (d: number) => new Date(at).toDateString() === new Date(d).toDateString();
  return is(now) ? 'අද' : is(now + 86400000) ? 'හෙට' : DAY_NAMES[new Date(at).getDay()];
};

export const timeOf = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });

/** "හෙට 9:00". */
export const whenText = (at: number) => `${dayWord(at)} ${timeOf(at)}`;

/** How long ago a visit was: "දින 45 කට පෙර", or months from two months on. */
export const agoText = (at: number, now = Date.now()) => {
  const days = Math.floor((now - at) / 86400000);
  return days < 60 ? `දින ${days} කට පෙර` : `මාස ${Math.floor(days / 30)} කට පෙර`;
};
