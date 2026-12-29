import { getDefaultTriggerSchedule } from '@/triggers/utils/getDefaultTriggerSchedule';

describe('getDefaultTriggerSchedule', () => {
  it('returns the default schedule for DAYS interval', () => {
    const result = getDefaultTriggerSchedule('DAYS');
    expect(result).toEqual({
      schedule: { day: 1, hour: 0, minute: 0 },
      type: 'DAYS',
    });
  });

  it('returns the default schedule for HOURS interval', () => {
    const result = getDefaultTriggerSchedule('HOURS');
    expect(result).toEqual({
      schedule: { hour: 1, minute: 0 },
      type: 'HOURS',
    });
  });

  it('returns the default schedule for MINUTES interval', () => {
    const result = getDefaultTriggerSchedule('MINUTES');
    expect(result).toEqual({
      schedule: { minute: 1 },
      type: 'MINUTES',
    });
  });

  it('returns the default schedule for CUSTOM interval', () => {
    const DEFAULT_CRON_PATTERN = '0 */1 * * *';
    const result = getDefaultTriggerSchedule('CUSTOM');
    expect(result).toEqual({
      pattern: DEFAULT_CRON_PATTERN,
      type: 'CUSTOM',
    });
  });

  it('throws an error for an invalid interval', () => {
    // @ts-expect-error Testing invalid input
    expect(() => getDefaultTriggerSchedule('INVALID')).toThrow(
      'Invalid cron trigger interval',
    );
  });
});
