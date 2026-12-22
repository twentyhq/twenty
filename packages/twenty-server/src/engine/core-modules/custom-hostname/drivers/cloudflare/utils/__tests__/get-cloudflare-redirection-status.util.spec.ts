import { getCloudflareRedirectionStatus } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-cloudflare-redirection-status.util';

const MISSING_CNAME_ERRORS = ['custom hostname does not CNAME to this zone.'];

describe('getCloudflareRedirectionStatus', () => {
  it('is pending right after creation, even when the CNAME is missing', () => {
    expect(
      getCloudflareRedirectionStatus({
        created_at: new Date().toISOString(),
        verification_errors: MISSING_CNAME_ERRORS,
      }),
    ).toBe('pending');
  });

  it('is an error when the CNAME is still missing later', () => {
    expect(
      getCloudflareRedirectionStatus({
        created_at: '2020-01-01T00:00:00.000Z',
        verification_errors: MISSING_CNAME_ERRORS,
      }),
    ).toBe('error');
  });

  it('is a success when Cloudflare reports no error', () => {
    expect(
      getCloudflareRedirectionStatus({
        created_at: '2020-01-01T00:00:00.000Z',
      }),
    ).toBe('success');
  });
});
