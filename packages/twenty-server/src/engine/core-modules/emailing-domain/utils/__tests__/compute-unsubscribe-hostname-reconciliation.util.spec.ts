import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { computeUnsubscribeHostnameReconciliation } from 'src/engine/core-modules/emailing-domain/utils/compute-unsubscribe-hostname-reconciliation.util';

describe('computeUnsubscribeHostnameReconciliation', () => {
  it('should restart a deleted hostname whose certificate timed out once the customer records resolve', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: {
          status: 'deleted',
          ssl: { status: 'validation_timed_out' },
        },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
        isRegistered: true,
        canRepair: true,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.PENDING, action: 'RESTART' });
  });

  it('should leave a deleted hostname alone while the customer records are missing', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: {
          status: 'deleted',
          ssl: { status: 'validation_timed_out' },
        },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
        isRegistered: true,
        canRepair: false,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.PENDING, action: 'NONE' });
  });

  it('should restart an active hostname whose certificate validation is stalled', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: {
          status: 'active',
          ssl: { status: 'pending_validation' },
        },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
        isRegistered: true,
        canRepair: true,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.PENDING, action: 'RESTART' });
  });

  it('should register a hostname that was never registered, whatever the customer records say', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: undefined,
        previousStatus: null,
        isRegistered: false,
        canRepair: false,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.PENDING, action: 'CREATE' });
  });

  it('should not re-create a hostname the provider removed while the customer records are missing', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: undefined,
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
        isRegistered: true,
        canRepair: false,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.PENDING, action: 'NONE' });
  });

  it('should re-create a hostname the provider removed once it can be repaired', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: undefined,
        previousStatus: UnsubscribeHostnameStatus.PENDING,
        isRegistered: true,
        canRepair: true,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.PENDING, action: 'CREATE' });
  });

  it('should be active only when both the hostname and its certificate are active', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: { status: 'active', ssl: { status: 'active' } },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
        isRegistered: true,
        canRepair: true,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.ACTIVE, action: 'NONE' });
  });

  it('should demote an active row whose hostname moved away', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: { status: 'moved', ssl: { status: 'active' } },
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
        isRegistered: true,
        canRepair: false,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.PENDING, action: 'NONE' });
  });

  it('should keep an active row active while its certificate renews', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: {
          status: 'active',
          ssl: { status: 'pending_validation' },
        },
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
        isRegistered: true,
        canRepair: true,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.ACTIVE, action: 'NONE' });
  });

  it('should fail a blocked hostname', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: { status: 'blocked', ssl: { status: 'initializing' } },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
        isRegistered: true,
        canRepair: false,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.FAILED, action: 'NONE' });
  });

  it('should fail a hostname whose certificate is refused by a CAA record', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: {
          status: 'active',
          ssl: {
            status: 'pending_validation',
            validation_errors: [
              { message: 'CAA records block issuance for links.example.com' },
            ],
          },
        },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
        isRegistered: true,
        canRepair: true,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.FAILED, action: 'RESTART' });
  });

  it('should always act on a state the provider gave up on once it can be repaired', () => {
    const gaveUpCustomHostnames = [
      { status: 'moved', ssl: { status: 'pending_validation' } },
      { status: 'deleted', ssl: { status: 'validation_timed_out' } },
      { status: 'blocked', ssl: { status: 'pending_validation' } },
      { status: 'active', ssl: { status: 'validation_timed_out' } },
      { status: 'active', ssl: { status: 'issuance_timed_out' } },
      { status: 'active', ssl: { status: 'expired' } },
      undefined,
    ] as const;

    for (const customHostname of gaveUpCustomHostnames) {
      for (const previousStatus of [
        null,
        UnsubscribeHostnameStatus.PENDING,
        UnsubscribeHostnameStatus.ACTIVE,
        UnsubscribeHostnameStatus.FAILED,
      ]) {
        const { action } = computeUnsubscribeHostnameReconciliation({
          customHostname,
          previousStatus,
          isRegistered: true,
          canRepair: true,
        });

        expect(action).not.toBe('NONE');
      }
    }
  });
});
