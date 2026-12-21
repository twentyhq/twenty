import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { computeUnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/utils/compute-unsubscribe-hostname-status.util';

const CAA_ERROR = {
  message:
    'CAA records block issuance. Please remove all CAA records or add records for this authority.',
};

describe('computeUnsubscribeHostnameStatus', () => {
  it('should be pending when the provider does not know the hostname', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: undefined,
        previousStatus: null,
      }),
    ).toBe(UnsubscribeHostnameStatus.PENDING);
  });

  it('should be pending once the provider deleted a hostname, even one that was active', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: {
          status: 'deleted',
          ssl: {
            status: 'validation_timed_out',
            validation_errors: [CAA_ERROR],
          },
        },
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
      }),
    ).toBe(UnsubscribeHostnameStatus.PENDING);
  });

  it('should be pending while certificate validation stalls although routing works', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: {
          status: 'active',
          ssl: { status: 'pending_validation' },
        },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
      }),
    ).toBe(UnsubscribeHostnameStatus.PENDING);
  });

  it('should be active while the hostname redeploys with a valid certificate', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: {
          status: 'active_redeploying',
          ssl: { status: 'active' },
        },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
      }),
    ).toBe(UnsubscribeHostnameStatus.ACTIVE);
  });

  it('should stay active while an active hostname renews its certificate', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: {
          status: 'active_redeploying',
          ssl: { status: 'pending_issuance' },
        },
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
      }),
    ).toBe(UnsubscribeHostnameStatus.ACTIVE);
  });

  it('should not become active on a certificate still being issued for the first time', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: {
          status: 'active',
          ssl: { status: 'pending_issuance' },
        },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
      }),
    ).toBe(UnsubscribeHostnameStatus.PENDING);
  });

  it('should demote an active row whose routing record was removed', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: { status: 'moved', ssl: { status: 'active' } },
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
      }),
    ).toBe(UnsubscribeHostnameStatus.PENDING);
  });

  it('should fail a blocked hostname', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: { status: 'blocked', ssl: { status: 'active' } },
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
      }),
    ).toBe(UnsubscribeHostnameStatus.FAILED);
  });

  it('should fail a hostname whose certificate is refused by a CAA record, even after the hostname gave up', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: {
          status: 'moved',
          ssl: { status: 'pending_validation', validation_errors: [CAA_ERROR] },
        },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
      }),
    ).toBe(UnsubscribeHostnameStatus.FAILED);
  });

  it('should ignore a stale CAA error once the certificate is active', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: {
          status: 'active',
          ssl: { status: 'active', validation_errors: [CAA_ERROR] },
        },
        previousStatus: UnsubscribeHostnameStatus.FAILED,
      }),
    ).toBe(UnsubscribeHostnameStatus.ACTIVE);
  });
});
