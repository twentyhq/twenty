import { isNonEmptyString } from '@sniptt/guards';

import { PASSWORD_SIGN_IN_RATE_LIMIT } from 'src/engine/core-modules/auth/constants/password-sign-in-rate-limit.constant';
import { getClientNetworkFromIp } from 'src/engine/core-modules/throttler/utils/get-client-network-from-ip.util';

const buildBucket = ({ scope, limit }: { scope: string; limit: number }) => ({
  key: `{password-sign-in}:${scope}`,
  burst: limit,
  refillPerWindow: limit,
  windowMs: PASSWORD_SIGN_IN_RATE_LIMIT.windowMs,
});

export const buildPasswordSignInRateLimitBuckets = ({
  email,
  clientIp,
}: {
  email: string;
  clientIp: string | undefined;
}) => {
  const normalizedEmail = email
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
  const perEmailBucket = buildBucket({
    scope: `email:${normalizedEmail}`,
    limit: PASSWORD_SIGN_IN_RATE_LIMIT.perEmailLimit,
  });

  if (!isNonEmptyString(clientIp)) {
    return { emailBuckets: [perEmailBucket], ipBuckets: [] };
  }

  const clientNetwork = getClientNetworkFromIp(clientIp);

  return {
    emailBuckets: [
      buildBucket({
        scope: `email-and-ip:${clientNetwork}:${normalizedEmail}`,
        limit: PASSWORD_SIGN_IN_RATE_LIMIT.perEmailAndIpLimit,
      }),
      perEmailBucket,
    ],
    ipBuckets: [
      buildBucket({
        scope: `ip:${clientNetwork}`,
        limit: PASSWORD_SIGN_IN_RATE_LIMIT.perIpLimit,
      }),
    ],
  };
};
