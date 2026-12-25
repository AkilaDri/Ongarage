export const DAY_NAMES = ['ඉරි', 'සඳු', 'අඟ', 'බදා', 'බ්‍රහ', 'සිකු', 'සෙන'];

/** A day as the garage would say it: today, tomorrow, or the weekday. */
export const dayWord = (at: number, now = Date.now()) => {
  const is = (d: number) => new Date(at).toDateString() === new Date(d).toDateString();
  return is(now) ? 'අද' : is(now + 86400000) ? 'හෙට' : DAY_NAMES[new Date(at).getDay()];
};

export const timeOf = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });

/** "හෙට 9:00". */
export const whenText = (at: number) => `${dayWord(at)} ${timeOf(at)}`;
