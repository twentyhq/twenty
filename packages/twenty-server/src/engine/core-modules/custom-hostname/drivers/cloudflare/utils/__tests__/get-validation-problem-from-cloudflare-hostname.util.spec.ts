import { getValidationProblemFromCloudflareHostname } from 'src/engine/core-modules/custom-hostname/drivers/cloudflare/utils/get-validation-problem-from-cloudflare-hostname.util';

const CAA_ERROR = {
  message:
    'CAA records block issuance. Please remove all CAA records or add records for this authority (pki.goog).',
};

const RATE_LIMIT_ERROR = {
  message: 'The authority has rate limited these domains.',
};

describe('getValidationProblemFromCloudflareHostname', () => {
  it('should find no problem on a hostname that waits for DNS', () => {
    expect(
      getValidationProblemFromCloudflareHostname({
        status: 'pending',
        ssl: { status: 'pending_validation' },
      }),
    ).toBeNull();
  });

  it.each(['blocked', 'pending_blocked'] as const)(
    'should report a %s hostname as refused',
    (status) => {
      expect(
        getValidationProblemFromCloudflareHostname({
          status,
          ssl: { status: 'active' },
        }),
      ).toBe('refused');
    },
  );

  it('should report a CAA error as refused, even after validation stopped', () => {
    expect(
      getValidationProblemFromCloudflareHostname({
        status: 'moved',
        ssl: {
          status: 'validation_timed_out',
          validation_errors: [{}, CAA_ERROR],
        },
      }),
    ).toBe('refused');
  });

  it('should report a rate limit while the certificate is still being validated', () => {
    expect(
      getValidationProblemFromCloudflareHostname({
        status: 'active',
        ssl: {
          status: 'pending_validation',
          validation_errors: [RATE_LIMIT_ERROR],
        },
      }),
    ).toBe('rate_limited');
  });

  it.each([
    { status: 'moved', sslStatus: 'pending_validation' },
    { status: 'active', sslStatus: 'validation_timed_out' },
  ] as const)(
    'should ignore an old rate limit on a $status hostname with a $sslStatus certificate',
    ({ status, sslStatus }) => {
      expect(
        getValidationProblemFromCloudflareHostname({
          status,
          ssl: { status: sslStatus, validation_errors: [RATE_LIMIT_ERROR] },
        }),
      ).toBeNull();
    },
  );
});
