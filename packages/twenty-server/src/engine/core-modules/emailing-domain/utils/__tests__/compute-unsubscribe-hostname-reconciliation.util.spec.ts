import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { computeUnsubscribeHostnameReconciliation } from 'src/engine/core-modules/emailing-domain/utils/compute-unsubscribe-hostname-reconciliation.util';

describe('computeUnsubscribeHostnameReconciliation', () => {
  it('should restart a hostname whose certificate validation stalled although routing works', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: {
          status: 'active',
          ssl: { status: 'pending_validation' },
        },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.PENDING, repair: 'RESTART' });
  });

  it('should recreate a hostname the provider deleted after its certificate timed out', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: {
          status: 'deleted',
          ssl: { status: 'validation_timed_out' },
        },
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
      }),
    ).toEqual({
      status: UnsubscribeHostnameStatus.PENDING,
      repair: 'RECREATE',
    });
  });

  it('should register a hostname the provider does not know', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: undefined,
        previousStatus: UnsubscribeHostnameStatus.PENDING,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.PENDING, repair: 'CREATE' });
  });

  it('should be active while the hostname redeploys with a valid certificate', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: {
          status: 'active_redeploying',
          ssl: { status: 'active' },
        },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.ACTIVE, repair: 'NONE' });
  });

  it('should stay active while an active hostname renews its certificate', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: {
          status: 'active_redeploying',
          ssl: { status: 'pending_issuance' },
        },
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.ACTIVE, repair: 'NONE' });
  });

  it('should not become active on a certificate still being issued for the first time', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: {
          status: 'active',
          ssl: { status: 'pending_issuance' },
        },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.PENDING, repair: 'RESTART' });
  });

  it('should demote an active row whose routing record was removed', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: { status: 'moved', ssl: { status: 'active' } },
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.PENDING, repair: 'RESTART' });
  });

  it('should fail a blocked hostname', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: { status: 'blocked', ssl: { status: 'active' } },
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.FAILED, repair: 'RESTART' });
  });

  it('should fail a hostname whose certificate is refused by a CAA record, even after the hostname gave up', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: {
          status: 'moved',
          ssl: {
            status: 'pending_validation',
            validation_errors: [
              {
                message:
                  'CAA records block issuance. Please remove all CAA records or add records for this authority.',
              },
            ],
          },
        },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.FAILED, repair: 'RESTART' });
  });

  it('should wait while the certificate authority rate limits a hostname still being validated', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: {
          status: 'pending',
          ssl: {
            status: 'pending_validation',
            validation_errors: [
              { message: 'The authority has rate limited these domains.' },
            ],
          },
        },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.PENDING, repair: 'NONE' });
  });

  it('should restart a hostname the provider gave up on despite a stale rate limit error', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: {
          status: 'moved',
          ssl: {
            status: 'pending_validation',
            validation_errors: [
              { message: 'The authority has rate limited these domains.' },
            ],
          },
        },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.PENDING, repair: 'RESTART' });
  });

  it('should ignore a stale CAA error once the certificate is active', () => {
    expect(
      computeUnsubscribeHostnameReconciliation({
        customHostname: {
          status: 'active',
          ssl: {
            status: 'active',
            validation_errors: [{ message: 'CAA record prevents issuance' }],
          },
        },
        previousStatus: UnsubscribeHostnameStatus.FAILED,
      }),
    ).toEqual({ status: UnsubscribeHostnameStatus.ACTIVE, repair: 'NONE' });
  });
});
