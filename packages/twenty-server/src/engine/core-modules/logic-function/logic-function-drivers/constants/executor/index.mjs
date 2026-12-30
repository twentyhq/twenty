import { promises as fs } from 'fs';
import { createHash } from 'crypto';
import http from 'http';
import https from 'https';
import { syncBuiltinESMExports } from 'module';

import { startEgressRelay } from './egress-relay.mjs';
import { appendCausesToErrorMessage } from './error-causes.mjs';
import { claimOutboundHostGuardOrThrow } from './outbound-host-guard.mjs';

// The runtime parses each event with the global JSON.parse, so a warm container's
// bundle could otherwise strip the host list from the next invocation's event.
Object.freeze(JSON);
Object.defineProperty(globalThis, 'JSON', {
  writable: false,
  configurable: false,
});

const outboundHostGuard = claimOutboundHostGuardOrThrow();

const EGRESS_RELAY_HOST = '127.0.0.1';
// Read by the server from the invocation's log tail; must match EXECUTOR_SOCKET_USAGE_LOG_PREFIX.
const SOCKET_USAGE_LOG_PREFIX = 'TWENTY_EXECUTOR_SOCKET_USAGE ';
const writeToStdout = process.stdout.write.bind(process.stdout);

let egressRelay = null;

const defaultAgentsToProxy = (proxyEnv) => {
  for (const agentModule of [http, https]) {
    agentModule.Agent = new Proxy(agentModule.Agent, {
      construct: (target, [options, ...otherArguments], newTarget) =>
        Reflect.construct(
          target,
          [
            options?.proxyEnv === undefined
              ? { ...options, proxyEnv }
              : options,
            ...otherArguments,
          ],
          newTarget,
        ),
    });
  }
  syncBuiltinESMExports();
};

const getHostname = (url) =>
  url ? new URL(url).hostname.replace(/^\[|\]$/g, '') : null;

const routeEgress = async (env) => {
  const egressProxyUrl = env?.TWENTY_EGRESS_PROXY_URL;

  if (!egressProxyUrl && !egressRelay) {
    return [];
  }

  if (!egressRelay) {
    egressRelay = await startEgressRelay();

    const proxyEnv = {
      HTTP_PROXY: egressRelay.url,
      HTTPS_PROXY: egressRelay.url,
      // Left unset, fetch re-reads NO_PROXY from process.env on every request, where app code can set it.
      NO_PROXY: '',
    };

    http.setGlobalProxyFromEnv(proxyEnv);
    defaultAgentsToProxy(proxyEnv);
  }

  egressRelay.setUpstreamProxy(egressProxyUrl);

  return egressProxyUrl
    ? [EGRESS_RELAY_HOST, getHostname(egressProxyUrl)]
    : [EGRESS_RELAY_HOST];
};

const reportSocketUsage = () => {
  const socketUsage = outboundHostGuard.takeSocketUsage();

  if (
    socketUsage.rawTcpConnections > 0 ||
    socketUsage.udpSends > 0 ||
    socketUsage.dnsQueries > 0
  ) {
    writeToStdout(`${SOCKET_USAGE_LOG_PREFIX}${JSON.stringify(socketUsage)}\n`);
  }
};

export const handler = async (event) => {
  const { code, params, context, env, handlerName, isWarmUp } = event;
  const isUnrestricted =
    !env?.TWENTY_EGRESS_PROXY_URL && !env?.TWENTY_ALLOWED_OUTBOUND_HOSTS;

  // oxlint-disable-next-line no-undef
  const oldProcessEnv = { ...process.env };

  try {
    const appEnv = { ...env };

    delete appEnv.TWENTY_EGRESS_PROXY_URL;

    // oxlint-disable-next-line no-undef
    process.env = { ...process.env, ...appEnv };

    const egressProxyHosts = await routeEgress(env);

    // Not lifted on return, so work the bundle deferred stays restricted until the next invocation.
    if (env?.TWENTY_EGRESS_PROXY_URL) {
      outboundHostGuard.restrictToEgressProxy(egressProxyHosts);
    } else if (env?.TWENTY_ALLOWED_OUTBOUND_HOSTS) {
      outboundHostGuard.restrict([
        ...JSON.parse(env.TWENTY_ALLOWED_OUTBOUND_HOSTS),
        ...egressProxyHosts,
      ]);
    } else {
      outboundHostGuard.lift();
    }

    outboundHostGuard.takeSocketUsage();

    const mainFile = code
      ? await loadFromPayload(code)
      : await import('./prebuilt-logic-function.mjs');

    if (isWarmUp) {
      return null;
    }

    const handlerFn = handlerName
      .split('.')
      .reduce((obj, key) => obj[key], mainFile);

    return await handlerFn(params, context);
  } catch (error) {
    throw appendCausesToErrorMessage(error);
  } finally {
    // The relay's own sockets would count as raw, and it outlives the run that started it.
    if (isUnrestricted && !isWarmUp && egressRelay === null) {
      reportSocketUsage();
    }

    await egressRelay?.closeConnections();

    // oxlint-disable-next-line no-undef
    process.env = oldProcessEnv;
  }
};

const loadFromPayload = async (code) => {
  // Use a content-hash filename so identical code is written once per
  // warm container and Node's ESM module cache can short-circuit subsequent
  // `import(mainPath)` calls. With random names, every warm invocation
  // re-parsed and re-evaluated the entire user bundle (~hundreds of ms
  // for typical apps, dominating Lambda warm-start latency).
  //
  // Implication: any module-scoped state and side-effects in the user
  // bundle (e.g. in-memory caches) are now intentionally shared across
  // invocations of the same container. Logic functions are expected to
  // treat module scope as a per-container cache, not as per-call isolation.
  //
  // Disk usage tradeoff: when a logic function's compiled bundle changes
  // (e.g. on app deploy), a new file is written and the previous one stays
  // until the container is recycled. This is bounded by the number of
  // distinct bundle hashes a single container sees during its lifetime,
  // which is small in practice; Lambda wipes /tmp on container recycle.
  const codeHash = createHash('sha256').update(code).digest('hex');
  const mainPath = `/tmp/${codeHash}.mjs`;

  try {
    await fs.access(mainPath);
  } catch {
    await fs.writeFile(mainPath, code, 'utf8');
  }

  // Intentionally NOT removing `mainPath` after import so subsequent warm
  // invocations hit Node's ESM cache (see comment above).
  return import(mainPath);
};
