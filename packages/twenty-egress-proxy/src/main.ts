import { lookup } from 'node:dns/promises';

import { importEgressProxyTokenKey } from 'twenty-shared/logic-function';
import { isNonEmptyString } from 'twenty-shared/utils';

import { createEgressProxyServer } from './create-egress-proxy-server';
import { drainEgressProxyServer } from './utils/drain-egress-proxy-server';
import { isPublicAddress } from './utils/is-public-address';
import { writeLogEvent } from './utils/write-log-event';

const DEFAULT_PORT = 3128;
const TLS_PORT = 443;
const TUNNEL_IDLE_TIMEOUT_MS = 5 * 60_000;
// Exits before the orchestrator's kill, which comes 30 seconds after SIGTERM by default on ECS and Kubernetes.
const SHUTDOWN_GRACE_PERIOD_MS = 25_000;

const tokenPublicKeys = (process.env.EGRESS_PROXY_TOKEN_PUBLIC_KEYS ?? '')
  .split(',')
  .filter(isNonEmptyString);

if (tokenPublicKeys.length === 0) {
  throw new Error('EGRESS_PROXY_TOKEN_PUBLIC_KEYS is required');
}

const server = createEgressProxyServer({
  tokenPublicKeys: await Promise.all(
    tokenPublicKeys.map((key) =>
      importEgressProxyTokenKey({ key, usage: 'verify' }),
    ),
  ),
  allowedPort: TLS_PORT,
  idleTimeoutMs: TUNNEL_IDLE_TIMEOUT_MS,
  lookupAddresses: async (hostname) =>
    (await lookup(hostname, { all: true })).map(({ address }) => address),
  isAllowedAddress: isPublicAddress,
  log: writeLogEvent,
}).listen(Number(process.env.EGRESS_PROXY_PORT ?? DEFAULT_PORT));

process.once('SIGTERM', () => {
  void drainEgressProxyServer({
    server,
    gracePeriodMs: SHUTDOWN_GRACE_PERIOD_MS,
  }).then(() => process.exit(0));
});
