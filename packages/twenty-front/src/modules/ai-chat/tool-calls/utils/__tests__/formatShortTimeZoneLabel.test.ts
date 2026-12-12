import { formatShortTimeZoneLabel } from '@/ai-chat/tool-calls/utils/formatShortTimeZoneLabel';

describe('formatShortTimeZoneLabel', () => {
  it('shows the city and the offset in effect on the reference date', () => {
    expect(
      formatShortTimeZoneLabel({
        timeZone: 'Europe/Paris',
        referenceDate: new Date('2026-10-07T09:00:00Z'),
      }),
    ).toBe('Paris · GMT+2');
    expect(
      formatShortTimeZoneLabel({
        timeZone: 'Europe/Paris',
        referenceDate: new Date('2026-12-07T09:00:00Z'),
      }),
    ).toBe('Paris · GMT+1');
  });

  it('spells out a multi-word city', () => {
    expect(
      formatShortTimeZoneLabel({
        timeZone: 'America/New_York',
        referenceDate: new Date('2026-12-07T09:00:00Z'),
      }),
    ).toBe('New York · GMT-5');
  });

  it('shows only the offset when the time zone has no city', () => {
    expect(
      formatShortTimeZoneLabel({
        timeZone: 'UTC',
        referenceDate: new Date('2026-12-07T09:00:00Z'),
      }),
    ).toBe('GMT+0');
  });

  it('falls back to the raw value for an unknown time zone', () => {
    expect(formatShortTimeZoneLabel({ timeZone: 'Mars/Olympus' })).toBe(
      'Mars/Olympus',
    );
  });
});
