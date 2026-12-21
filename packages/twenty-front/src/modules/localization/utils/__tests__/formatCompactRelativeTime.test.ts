import { formatCompactRelativeTime } from '@/localization/utils/formatCompactRelativeTime';

describe('formatCompactRelativeTime', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-08-27T12:00:00Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    { isoDate: '2026-08-27T11:00:00Z', label: '1h ago' },
    { isoDate: '2026-08-27T11:59:50Z', label: 'now' },
    { isoDate: '2026-08-27T13:00:00Z', label: 'in 1h' },
  ])('formats $isoDate as $label', ({ isoDate, label }) => {
    expect(formatCompactRelativeTime({ isoDate, locale: 'en-US' })).toBe(label);
  });
});
