import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { shouldRepairUnsubscribeHostname } from 'src/engine/core-modules/emailing-domain/utils/should-repair-unsubscribe-hostname.util';

const HOURLY_SWEEP = {
  status: UnsubscribeHostnameStatus.PENDING,
  customHostname: { validationProblem: null },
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

  it('should wait while the certificate authority rate limits, even when the user asks', async () => {
    expect(
      await shouldRepairUnsubscribeHostname({
        ...HOURLY_SWEEP,
        customHostname: { validationProblem: 'rate_limited' },
        isUserTriggered: true,
      }),
    ).toBe(false);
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

  it('should register a missing hostname without waiting for DNS', async () => {
    expect(
      await shouldRepairUnsubscribeHostname({
        ...HOURLY_SWEEP,
        customHostname: undefined,
        areCnameRecordsPublished: async () => false,
      }),
    ).toBe(true);
  });

  it('should wait for DNS before repairing in the sweep, so abandoned setups do not loop', async () => {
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
