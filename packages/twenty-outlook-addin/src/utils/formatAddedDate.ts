import { i18n } from '../shared/i18n';

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60],
  ['month', 30 * 24 * 60 * 60],
  ['week', 7 * 24 * 60 * 60],
  ['day', 24 * 60 * 60],
  ['hour', 60 * 60],
  ['minute', 60],
];

// "Added 3 days ago", as in the identifier bar of a Twenty record page
export const formatAddedDate = (
  createdAt: string,
  now = Date.now(),
): string => {
  const elapsedSeconds = (now - new Date(createdAt).getTime()) / 1000;
  const [unit, unitSeconds] = UNITS.find(
    ([, seconds]) => elapsedSeconds >= seconds,
  ) ?? ['minute', 60];
  const relativeDate = new Intl.RelativeTimeFormat(i18n.locale, {
    numeric: 'auto',
  }).format(-Math.max(1, Math.floor(elapsedSeconds / unitSeconds)), unit);

  return i18n._('Added {relativeDate}', { relativeDate });
};
