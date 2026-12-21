import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { shouldRepairUnsubscribeHostname } from 'src/engine/core-modules/emailing-domain/utils/should-repair-unsubscribe-hostname.util';

const RATE_LIMITED_SSL = {
  status: 'pending_validation' as const,
  validation_errors: [
    { message: 'The authority has rate limited these domains.' },
  ],
};

const HOURLY_SWEEP = {
  status: UnsubscribeHostnameStatus.PENDING,
  customHostname: undefined,
  isRegistered: true,
  isUserTriggered: false,
  isDailyRetryHour: false,
  areCnameRecordsPublished: async () => true,
};

describe('shouldRepairUnsubscribeHostname', () => {
  it('should leave an active hostname alone, even when the user asks', async () => {
    expect(
      await shouldRepairUnsubscribeHostname({
        ...HOURLY_SWEEP,
        status: UnsubscribeHostnameStatus.ACTIVE,
        isUserTriggered: true,
      }),
    ).toBe(false);
  });

  it('should wait while the certificate authority rate limits a hostname Cloudflare still validates, even when the user asks', async () => {
    expect(
      await shouldRepairUnsubscribeHostname({
        ...HOURLY_SWEEP,
        customHostname: { status: 'pending', ssl: RATE_LIMITED_SSL },
        isUserTriggered: true,
      }),
    ).toBe(false);
  });

  it('should repair a hostname Cloudflare gave up on despite a stale rate limit error', async () => {
    expect(
      await shouldRepairUnsubscribeHostname({
        ...HOURLY_SWEEP,
        customHostname: { status: 'moved', ssl: RATE_LIMITED_SSL },
      }),
    ).toBe(true);
  });

  it('should repair right away when the user asks, without waiting for DNS', async () => {
    expect(
      await shouldRepairUnsubscribeHostname({
        ...HOURLY_SWEEP,
        status: UnsubscribeHostnameStatus.FAILED,
        isUserTriggered: true,
        areCnameRecordsPublished: async () => false,
      }),
    ).toBe(true);
  });

  it('should register a never registered hostname without waiting for DNS', async () => {
    expect(
      await shouldRepairUnsubscribeHostname({
        ...HOURLY_SWEEP,
        isRegistered: false,
        areCnameRecordsPublished: async () => false,
      }),
    ).toBe(true);
  });

  it('should keep the daily retry for a blocked hostname we never stored an id for', async () => {
    expect(
      await shouldRepairUnsubscribeHostname({
        ...HOURLY_SWEEP,
        status: UnsubscribeHostnameStatus.FAILED,
        customHostname: { status: 'blocked', ssl: { status: 'active' } },
        isRegistered: false,
      }),
    ).toBe(false);
  });

  it('should wait for DNS before recreating a deleted hostname we never stored an id for', async () => {
    expect(
      await shouldRepairUnsubscribeHostname({
        ...HOURLY_SWEEP,
        customHostname: {
          status: 'deleted',
          ssl: { status: 'validation_timed_out' },
        },
        isRegistered: false,
        areCnameRecordsPublished: async () => false,
      }),
    ).toBe(false);
  });

  it('should wait for DNS before repairing a registered hostname, so abandoned setups do not loop', async () => {
    expect(
      await shouldRepairUnsubscribeHostname({
        ...HOURLY_SWEEP,
        areCnameRecordsPublished: async () => false,
      }),
    ).toBe(false);
    expect(await shouldRepairUnsubscribeHostname(HOURLY_SWEEP)).toBe(true);
  });

  it('should retry a failed hostname only in its daily hour', async () => {
    const failed = {
      ...HOURLY_SWEEP,
      status: UnsubscribeHostnameStatus.FAILED,
    };

    expect(await shouldRepairUnsubscribeHostname(failed)).toBe(false);
    expect(
      await shouldRepairUnsubscribeHostname({
        ...failed,
        isDailyRetryHour: true,
      }),
    ).toBe(true);
  });
});
