import { getRecordStatusFromCloudflareHostnameStatus } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-record-status-from-cloudflare-hostname-status.util';

describe('getRecordStatusFromCloudflareHostnameStatus', () => {
  it.each([
    ['active', 'success'],
    ['active_redeploying', 'success'],
    ['pending', 'pending'],
    [undefined, 'pending'],
    ['moved', 'error'],
    ['blocked', 'error'],
    ['deleted', 'error'],
  ] as const)('maps %s to %s', (hostnameStatus, expectedStatus) => {
    expect(getRecordStatusFromCloudflareHostnameStatus(hostnameStatus)).toBe(
      expectedStatus,
    );
  });

  it('never counts a status unknown to the SDK as working', () => {
    const hostnameStatus = JSON.parse('"some_new_status"');

    expect(getRecordStatusFromCloudflareHostnameStatus(hostnameStatus)).toBe(
      'pending',
    );
  });
});
