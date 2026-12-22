import { getCloudflareSslStatus } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-cloudflare-ssl-status.util';

describe('getCloudflareSslStatus', () => {
  it.each([
    ['active', 'success'],
    ['pending_validation', 'pending'],
    ['pending_deployment', 'pending'],
    [undefined, 'pending'],
    ['validation_timed_out', 'validation_timed_out'],
  ] as const)('maps %s to %s', (status, expectedStatus) => {
    expect(getCloudflareSslStatus({ status })).toBe(expectedStatus);
  });
});
