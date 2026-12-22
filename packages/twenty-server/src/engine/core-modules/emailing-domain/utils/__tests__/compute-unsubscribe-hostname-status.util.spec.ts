import { UnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/drivers/types/unsubscribe-hostname-status.type';
import { computeUnsubscribeHostnameStatus } from 'src/engine/core-modules/emailing-domain/utils/compute-unsubscribe-hostname-status.util';

const WORKING_HOSTNAME = {
  recordStatuses: { redirection: 'success', ssl: 'success' },
  isDeleted: false,
  validationProblem: null,
} as const;

const RENEWING_HOSTNAME = {
  ...WORKING_HOSTNAME,
  recordStatuses: { redirection: 'success', ssl: 'pending' },
} as const;

describe('computeUnsubscribeHostnameStatus', () => {
  it('should be pending when the hostname is not registered', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: undefined,
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
      }),
    ).toBe(UnsubscribeHostnameStatus.PENDING);
  });

  it('should be pending once the hostname is deleted, even with an old refusal', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: {
          recordStatuses: { redirection: 'error', ssl: 'error' },
          isDeleted: true,
          validationProblem: 'refused',
        },
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
      }),
    ).toBe(UnsubscribeHostnameStatus.PENDING);
  });

  it('should be active when both records work, even with an old refusal', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: { ...WORKING_HOSTNAME, validationProblem: 'refused' },
        previousStatus: UnsubscribeHostnameStatus.FAILED,
      }),
    ).toBe(UnsubscribeHostnameStatus.ACTIVE);
  });

  it('should stay active while an active hostname renews its certificate', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: RENEWING_HOSTNAME,
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
      }),
    ).toBe(UnsubscribeHostnameStatus.ACTIVE);
  });

  it('should not become active while the first certificate is still being issued', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: RENEWING_HOSTNAME,
        previousStatus: UnsubscribeHostnameStatus.PENDING,
      }),
    ).toBe(UnsubscribeHostnameStatus.PENDING);
  });

  it('should demote an active hostname whose routing record was removed', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: {
          ...WORKING_HOSTNAME,
          recordStatuses: { redirection: 'error', ssl: 'success' },
        },
        previousStatus: UnsubscribeHostnameStatus.ACTIVE,
      }),
    ).toBe(UnsubscribeHostnameStatus.PENDING);
  });

  it('should fail a refused hostname', () => {
    expect(
      computeUnsubscribeHostnameStatus({
        customHostname: { ...RENEWING_HOSTNAME, validationProblem: 'refused' },
        previousStatus: UnsubscribeHostnameStatus.PENDING,
      }),
    ).toBe(UnsubscribeHostnameStatus.FAILED);
  });
});
