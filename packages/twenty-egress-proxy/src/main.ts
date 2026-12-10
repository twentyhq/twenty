import { importEgressProxyTokenKey } from 'twenty-shared/logic-function';
import { isNonEmptyString } from 'twenty-shared/utils';

import { createEgressProxyServer } from './create-egress-proxy-server';
import { drainEgressProxyServer } from './utils/drain-egress-proxy-server';
import { isPublicAddress } from './utils/is-public-address';
import { parseInternalTargets } from './utils/parse-internal-targets';
import { resolveHostAddresses } from './utils/resolve-host-addresses';
import { writeLogEvent } from './utils/write-log-event';

const DEFAULT_PORT = 3128;
// Past it, CONNECTs get a 503; about half of what a 512 MB replica holds, at roughly 20 KB per tunnel.
const DEFAULT_MAX_CONNECTIONS = 10_000;
// A fifth of the connection cap, so one workspace can't take a whole replica.
const DEFAULT_MAX_TUNNELS_PER_WORKSPACE = 2_000;
const TUNNEL_IDLE_TIMEOUT_MS = 5 * 60_000;
// Exits before the orchestrator's kill, which comes 30 seconds after SIGTERM by default on ECS and Kubernetes.
const SHUTDOWN_GRACE_PERIOD_MS = 25_000;

const tokenPublicKeys = (process.env.EGRESS_PROXY_TOKEN_PUBLIC_KEYS ?? '')
  .split(',')
  .filter(isNonEmptyString);

if (tokenPublicKeys.length === 0) {
  throw new Error('EGRESS_PROXY_TOKEN_PUBLIC_KEYS is required');
}

// An empty value would otherwise become 0, which means a random port or no connection at all.
const readIntegerSetting = ({
  name,
  defaultValue,
  max = Number.MAX_SAFE_INTEGER,
}: {
  name: string;
  defaultValue: number;
  max?: number;
}): number => {
  const value = Number(process.env[name] || defaultValue);

  if (!Number.isInteger(value) || value < 1 || value > max) {
    throw new Error(`${name} must be an integer from 1 to ${max}`);
  }

  return value;
};

const port = readIntegerSetting({
  name: 'EGRESS_PROXY_PORT',
  defaultValue: DEFAULT_PORT,
  max: 65_535,
});
const maxConnections = readIntegerSetting({
  name: 'EGRESS_PROXY_MAX_CONNECTIONS',
  defaultValue: DEFAULT_MAX_CONNECTIONS,
});
const maxTunnelsPerWorkspace = readIntegerSetting({
  name: 'EGRESS_PROXY_MAX_TUNNELS_PER_WORKSPACE',
  defaultValue: DEFAULT_MAX_TUNNELS_PER_WORKSPACE,
});
// Twenty's own private hosts, for example its internal API: only these may resolve to private addresses.
const internalTargets = parseInternalTargets(
  process.env.EGRESS_PROXY_INTERNAL_TARGETS ?? '',
);

const server = createEgressProxyServer({
  tokenPublicKeys: await Promise.all(
    tokenPublicKeys.map((key) =>
      importEgressProxyTokenKey({ key, usage: 'verify' }),
    ),
  ),
  idleTimeoutMs: TUNNEL_IDLE_TIMEOUT_MS,
  lookupAddresses: resolveHostAddresses,
  isAllowedAddress: isPublicAddress,
  internalTargets,
  log: writeLogEvent,
  maxConnections,
  maxTunnelsPerWorkspace,
}).listen(port);

let drained: Promise<void> | undefined;

const drainThenExit = () => {
  drained ??= drainEgressProxyServer({
    server,
    gracePeriodMs: SHUTDOWN_GRACE_PERIOD_MS,
  }).then(() => process.exit());
};

process.once('SIGTERM', drainThenExit);

// Node advises against resuming after an uncaught error, so open tunnels get the grace period and the process exits.
process.on('uncaughtException', (error, origin) => {
  process.exitCode = 1;
  // Only the code: a message can carry request data.
  writeLogEvent({
    event: 'crashed',
    origin,
    errorCode:
      error instanceof Error && 'code' in error && isNonEmptyString(error.code)
        ? error.code
        : null,
  });
  drainThenExit();
});
