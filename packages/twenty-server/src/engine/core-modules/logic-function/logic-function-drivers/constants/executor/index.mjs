import { promises as fs } from 'fs';
import { createHash } from 'crypto';
import http from 'http';

import { claimOutboundHostGuardOrThrow } from './outbound-host-guard.mjs';

// The runtime parses each event with the global JSON.parse, so a warm container's
// bundle could otherwise strip the host list from the next invocation's event.
Object.freeze(JSON);
Object.defineProperty(globalThis, 'JSON', {
  writable: false,
  configurable: false,
});

const outboundHostGuard = claimOutboundHostGuardOrThrow();

let restoreDirectEgress = null;

// Returns the proxy host, which the guard must allow since it sees connections to the proxy.
const routeEgress = (env) => {
  restoreDirectEgress?.();
  restoreDirectEgress = null;

  const egressProxyUrl = env?.TWENTY_EGRESS_PROXY_URL;

  if (!egressProxyUrl) {
    return [];
  }

  restoreDirectEgress = http.setGlobalProxyFromEnv({
    HTTP_PROXY: egressProxyUrl,
    HTTPS_PROXY: egressProxyUrl,
    NO_PROXY: env.TWENTY_INTERNAL_API_URL
      ? new URL(env.TWENTY_INTERNAL_API_URL).hostname
      : '',
  });

  return [new URL(egressProxyUrl).hostname.replace(/^\[|\]$/g, '')];
};

export const handler = async (event) => {
  const { code, params, context, env, handlerName, isWarmUp } = event;

  // oxlint-disable-next-line no-undef
  const oldProcessEnv = { ...process.env };

  try {
    // oxlint-disable-next-line no-undef
    process.env = { ...process.env, ...(env ?? {}) };

    const egressProxyHosts = routeEgress(env);

    // Not lifted on return, so work the bundle deferred stays restricted until the next invocation.
    if (env?.TWENTY_ALLOWED_OUTBOUND_HOSTS) {
      outboundHostGuard.restrict([
        ...JSON.parse(env.TWENTY_ALLOWED_OUTBOUND_HOSTS),
        ...egressProxyHosts,
      ]);
    } else {
      outboundHostGuard.lift();
    }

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
  } finally {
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
