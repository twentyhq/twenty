import { getRecordStatusFromCloudflareSslStatus } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-record-status-from-cloudflare-ssl-status.util';

describe('getRecordStatusFromCloudflareSslStatus', () => {
  it.each([
    ['active', 'success'],
    ['initializing', 'pending'],
    ['pending_validation', 'pending'],
    [undefined, 'pending'],
    ['validation_timed_out', 'error'],
    ['expired', 'error'],
    ['deleted', 'error'],
  ] as const)('maps %s to %s', (sslStatus, expectedStatus) => {
    expect(getRecordStatusFromCloudflareSslStatus(sslStatus)).toBe(
      expectedStatus,
    );
  });

  it('never counts a status unknown to the SDK as working', () => {
    const sslStatus = JSON.parse('"some_new_status"');

    expect(getRecordStatusFromCloudflareSslStatus(sslStatus)).toBe('pending');
  });
});
