import { describe, expect, it } from 'vitest';

import onMeetingHorizonReached from '../on-meeting-horizon-reached';

describe('on-meeting-horizon-reached', () => {
  it('should be valid and run daily, spread over the day across workspaces', () => {
    expect(onMeetingHorizonReached.success).toBe(true);
    expect(onMeetingHorizonReached.config.cronTriggerSettings).toEqual({
      pattern: '0 0 * * *',
      spreadMs: 24 * 60 * 60 * 1000,
    });
    expect(
      onMeetingHorizonReached.config.databaseEventTriggerSettings,
    ).toBeUndefined();
  });
});
