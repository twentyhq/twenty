import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { getUnsubscribeHostnameRepairCondition } from 'src/engine/core-modules/emailing-domain/utils/get-unsubscribe-hostname-repair-condition.util';

describe('getUnsubscribeHostnameRepairCondition', () => {
  it('should register a never registered hostname without waiting for DNS', () => {
    expect(
      getUnsubscribeHostnameRepairCondition({
        reconciliation: {
          status: UnsubscribeHostnameStatus.PENDING,
          repair: 'CREATE',
        },
        isRegistered: false,
        isUserTriggered: false,
        isDailyRetryHour: false,
      }),
    ).toBe('REPAIR');
  });

  it('should wait for DNS before re-creating a hostname the provider dropped, so abandoned setups do not loop', () => {
    expect(
      getUnsubscribeHostnameRepairCondition({
        reconciliation: {
          status: UnsubscribeHostnameStatus.PENDING,
          repair: 'CREATE',
        },
        isRegistered: true,
        isUserTriggered: false,
        isDailyRetryHour: false,
      }),
    ).toBe('REPAIR_IF_DNS_PUBLISHED');
  });

  it('should repair right away when the user asks for a check', () => {
    expect(
      getUnsubscribeHostnameRepairCondition({
        reconciliation: {
          status: UnsubscribeHostnameStatus.FAILED,
          repair: 'RESTART',
        },
        isRegistered: true,
        isUserTriggered: true,
        isDailyRetryHour: false,
      }),
    ).toBe('REPAIR');
  });

  it('should retry a failed hostname only in its daily hour', () => {
    const failedRestart = {
      reconciliation: {
        status: UnsubscribeHostnameStatus.FAILED,
        repair: 'RESTART' as const,
      },
      isRegistered: true,
      isUserTriggered: false,
    };

    expect(
      getUnsubscribeHostnameRepairCondition({
        ...failedRestart,
        isDailyRetryHour: false,
      }),
    ).toBe('SKIP');
    expect(
      getUnsubscribeHostnameRepairCondition({
        ...failedRestart,
        isDailyRetryHour: true,
      }),
    ).toBe('REPAIR_IF_DNS_PUBLISHED');
  });
});
