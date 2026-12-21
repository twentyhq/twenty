import { buildPasswordSignInRateLimitBuckets } from 'src/engine/core-modules/auth/utils/build-password-sign-in-rate-limit-buckets.util';

const WINDOW_MS = 60_000;

const buildBuckets = (
  overrides: Partial<
    Parameters<typeof buildPasswordSignInRateLimitBuckets>[0]
  > = {},
) =>
  buildPasswordSignInRateLimitBuckets({
    email: 'user@example.com',
    clientIp: '203.0.113.7',
    perEmailAndIpLimit: 3,
    perEmailLimit: 30,
    perIpLimit: 15,
    windowMs: WINDOW_MS,
    ...overrides,
  });

const bucket = (scope: string, limit: number) => ({
  key: `{password-sign-in}:${scope}`,
  burst: limit,
  refillPerWindow: limit,
  windowMs: WINDOW_MS,
});

const EMAIL_AND_IP_BUCKET = bucket(
  'email-and-ip:203.0.113.7:user@example.com',
  3,
);
const EMAIL_BUCKET = bucket('email:user@example.com', 30);
const IP_BUCKET = bucket('ip:203.0.113.7', 15);

describe('buildPasswordSignInRateLimitBuckets', () => {
  it('should limit an email per client, an email across clients and a client across emails', () => {
    expect(buildBuckets()).toEqual({
      emailBuckets: [EMAIL_AND_IP_BUCKET, EMAIL_BUCKET],
      ipBuckets: [IP_BUCKET],
    });
  });

  it.each(['Victor@Example.com', 'v\u0130ctor@example.com'])(
    'should share buckets between victor@example.com and %s',
    (email) => {
      expect(buildBuckets({ email })).toEqual(
        buildBuckets({ email: 'victor@example.com' }),
      );
    },
  );

  it.each([undefined, ''])(
    'should only limit the email when the client IP is %p',
    (clientIp) => {
      expect(buildBuckets({ clientIp })).toEqual({
        emailBuckets: [EMAIL_BUCKET],
        ipBuckets: [],
      });
    },
  );

  it('should share buckets between IPv6 addresses of the same /64 only', () => {
    const buckets = buildBuckets({ clientIp: '2001:db8:1:2::1' });

    expect(buildBuckets({ clientIp: '2001:db8:1:2:a:b:c:d' })).toEqual(buckets);
    expect(buildBuckets({ clientIp: '2001:db8:1:3::1' })).not.toEqual(buckets);
  });

  it('should share buckets between an IPv4 address and its IPv6-mapped form', () => {
    expect(buildBuckets({ clientIp: '::ffff:203.0.113.7' })).toEqual(
      buildBuckets(),
    );
  });

  it.each([
    {
      name: 'perEmailAndIpLimit',
      overrides: { perEmailAndIpLimit: 0 },
      expected: { emailBuckets: [EMAIL_BUCKET], ipBuckets: [IP_BUCKET] },
    },
    {
      name: 'perEmailLimit',
      overrides: { perEmailLimit: 0 },
      expected: { emailBuckets: [EMAIL_AND_IP_BUCKET], ipBuckets: [IP_BUCKET] },
    },
    {
      name: 'perIpLimit',
      overrides: { perIpLimit: 0 },
      expected: {
        emailBuckets: [EMAIL_AND_IP_BUCKET, EMAIL_BUCKET],
        ipBuckets: [],
      },
    },
    {
      name: 'windowMs',
      overrides: { windowMs: 0 },
      expected: { emailBuckets: [], ipBuckets: [] },
    },
  ])('should skip what $name set to 0 turns off', ({ overrides, expected }) => {
    expect(buildBuckets(overrides)).toEqual(expected);
  });
});
