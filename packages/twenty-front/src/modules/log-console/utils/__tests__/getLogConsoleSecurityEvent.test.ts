import { getLogConsoleSecurityEvent } from '@/log-console/utils/getLogConsoleSecurityEvent';

describe('getLogConsoleSecurityEvent', () => {
  it('should flag a change to an app server variable as a warning', () => {
    expect(
      getLogConsoleSecurityEvent({
        event: 'ApplicationRegistrationVariableUpdated',
        timestamp: '2026-11-30T14:00:00.000Z',
        properties: { key: 'GITHUB_CLIENT_SECRET', changes: ['valueSet'] },
      }),
    ).toMatchObject({ color: 'orange', severity: 'warning' });
  });
});
