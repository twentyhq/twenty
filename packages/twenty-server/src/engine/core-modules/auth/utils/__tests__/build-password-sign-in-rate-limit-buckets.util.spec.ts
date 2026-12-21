import { buildPasswordSignInRateLimitBuckets } from 'src/engine/core-modules/auth/utils/build-password-sign-in-rate-limit-buckets.util';

const EMAIL = 'victor@example.com';
const CLIENT_IP = '203.0.113.7';

const bucket = ({ scope, limit }: { scope: string; limit: number }) => ({
  key: `{password-sign-in}:${scope}`,
  burst: limit,
  refillPerWindow: limit,
  windowMs: 900_000,
});

const buildBuckets = ({
  email = EMAIL,
  clientIp = CLIENT_IP,
}: {
  email?: string;
  clientIp?: string;
} = {}) => buildPasswordSignInRateLimitBuckets({ email, clientIp });

describe('buildPasswordSignInRateLimitBuckets', () => {
  it('should limit an email per client, an email across clients and a client across emails', () => {
    expect(buildBuckets()).toEqual({
      emailBuckets: [
        bucket({ scope: `email-and-ip:${CLIENT_IP}:${EMAIL}`, limit: 10 }),
        bucket({ scope: `email:${EMAIL}`, limit: 100 }),
      ],
      ipBuckets: [bucket({ scope: `ip:${CLIENT_IP}`, limit: 50 })],
    });
  });

  it.each(['Victor@Example.com', 'v\u0130ctor@example.com'])(
    `should share buckets between ${EMAIL} and %s`,
    (email) => {
      expect(buildBuckets({ email })).toEqual(buildBuckets());
    },
  );

  it.each([undefined, ''])(
    'should only limit the email when the client IP is %p',
    (clientIp) => {
      expect(
        buildPasswordSignInRateLimitBuckets({ email: EMAIL, clientIp }),
      ).toEqual({
        emailBuckets: [bucket({ scope: `email:${EMAIL}`, limit: 100 })],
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
    expect(buildBuckets({ clientIp: `::ffff:${CLIENT_IP}` })).toEqual(
      buildBuckets(),
    );
  });
});
