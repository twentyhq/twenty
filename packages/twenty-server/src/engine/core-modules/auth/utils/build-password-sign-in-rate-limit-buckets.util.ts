import { isNonEmptyString } from '@sniptt/guards';

import { getClientNetworkFromIp } from 'src/engine/core-modules/throttler/utils/get-client-network-from-ip.util';

export const buildPasswordSignInRateLimitBuckets = ({
  email,
  clientIp,
  perEmailAndIpLimit,
  perEmailLimit,
  perIpLimit,
  windowMs,
}: {
  email: string;
  clientIp: string | undefined;
  perEmailAndIpLimit: number;
  perEmailLimit: number;
  perIpLimit: number;
  windowMs: number;
}) => {
  const buildEnabledBucket = (scope: string, limit: number) =>
    limit > 0 && windowMs > 0
      ? [
          {
            key: `{password-sign-in}:${scope}`,
            burst: limit,
            refillPerWindow: limit,
            windowMs,
          },
        ]
      : [];

  const normalizedEmail = email
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
  const perEmailBucket = buildEnabledBucket(
    `email:${normalizedEmail}`,
    perEmailLimit,
  );

  if (!isNonEmptyString(clientIp)) {
    return { emailBuckets: perEmailBucket, ipBuckets: [] };
  }

  const clientNetwork = getClientNetworkFromIp(clientIp);

  return {
    emailBuckets: [
      ...buildEnabledBucket(
        `email-and-ip:${clientNetwork}:${normalizedEmail}`,
        perEmailAndIpLimit,
      ),
      ...perEmailBucket,
    ],
    ipBuckets: buildEnabledBucket(`ip:${clientNetwork}`, perIpLimit),
  };
};
