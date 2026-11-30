// In-process only, not a network boundary: child processes and native addons bypass it.
import dgram from 'node:dgram';
import dns from 'node:dns';
import { syncBuiltinESMExports } from 'node:module';
import net from 'node:net';

const WILDCARD_SUBDOMAIN_PREFIX = '*.';

let allowedHostPatterns = null;
let isInstalled = false;

const normalizeHost = (host) =>
  String(host)
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.$/, '');

const isHostAllowed = (host) => {
  if (allowedHostPatterns === null) {
    return true;
  }

  const normalizedHost = normalizeHost(host);

  return allowedHostPatterns.some((pattern) =>
    pattern.startsWith(WILDCARD_SUBDOMAIN_PREFIX)
      ? normalizedHost.endsWith(
          `.${pattern.slice(WILDCARD_SUBDOMAIN_PREFIX.length)}`,
        )
      : normalizedHost === pattern,
  );
};

const buildNotAllowedError = (target) => {
  const error = new Error(
    `Outbound connection to ${target} is not allowed: add it to allowedOutboundHosts in defineApplication()`,
  );

  error.code = 'ERR_OUTBOUND_HOST_NOT_ALLOWED';

  return error;
};

// net.connect() hands Socket#connect its normalized arguments as an array.
const getConnectTarget = (connectArguments) => {
  const [firstArgument, secondArgument] = Array.isArray(connectArguments[0])
    ? connectArguments[0]
    : connectArguments;

  if (typeof firstArgument === 'object' && firstArgument !== null) {
    return typeof firstArgument.path === 'string'
      ? { isSocketPath: true, target: firstArgument.path, lookup: undefined }
      : {
          isSocketPath: false,
          target: firstArgument.host ?? 'localhost',
          lookup: firstArgument.lookup,
        };
  }

  if (typeof firstArgument === 'string' && !/^\d+$/.test(firstArgument)) {
    return { isSocketPath: true, target: firstArgument, lookup: undefined };
  }

  return {
    isSocketPath: false,
    target: typeof secondArgument === 'string' ? secondArgument : 'localhost',
    lookup: undefined,
  };
};

const install = () => {
  if (isInstalled) {
    return;
  }

  isInstalled = true;

  const originalConnect = net.Socket.prototype.connect;

  net.Socket.prototype.connect = function (...connectArguments) {
    const { isSocketPath, target, lookup } = getConnectTarget(connectArguments);

    // A custom lookup could resolve an allowed name to any address.
    const hasCustomLookup =
      typeof lookup === 'function' && lookup !== dns.lookup;

    if (
      allowedHostPatterns !== null &&
      (isSocketPath || hasCustomLookup || !isHostAllowed(target))
    ) {
      const error = buildNotAllowedError(target);

      process.nextTick(() => this.destroy(error));

      return this;
    }

    return originalConnect.apply(this, connectArguments);
  };

  const originalLookup = dns.lookup;

  dns.lookup = function (hostname, ...lookupArguments) {
    if (!isHostAllowed(hostname)) {
      const callback = lookupArguments.at(-1);
      const error = buildNotAllowedError(hostname);

      if (typeof callback === 'function') {
        process.nextTick(() => callback(error));

        return;
      }

      throw error;
    }

    return originalLookup.call(this, hostname, ...lookupArguments);
  };

  const originalPromisesLookup = dns.promises.lookup;

  dns.promises.lookup = async function (hostname, ...lookupArguments) {
    if (!isHostAllowed(hostname)) {
      throw buildNotAllowedError(hostname);
    }

    return originalPromisesLookup.call(this, hostname, ...lookupArguments);
  };

  // Resolver queries name an arbitrary host, which is enough to send data out.
  for (const resolverTarget of [
    dns,
    dns.promises,
    dns.Resolver.prototype,
    dns.promises.Resolver.prototype,
  ]) {
    for (const methodName of Object.getOwnPropertyNames(resolverTarget)) {
      if (
        !/^resolve|^reverse$/.test(methodName) ||
        typeof resolverTarget[methodName] !== 'function'
      ) {
        continue;
      }

      const originalMethod = resolverTarget[methodName];

      resolverTarget[methodName] = function (hostname, ...methodArguments) {
        if (!isHostAllowed(hostname)) {
          const error = buildNotAllowedError(hostname);
          const callback = methodArguments.at(-1);

          if (typeof callback === 'function') {
            process.nextTick(() => callback(error));

            return undefined;
          }

          return Promise.reject(error);
        }

        return originalMethod.call(this, hostname, ...methodArguments);
      };
    }
  }

  const originalSend = dgram.Socket.prototype.send;

  dgram.Socket.prototype.send = function (...sendArguments) {
    if (allowedHostPatterns !== null) {
      throw buildNotAllowedError('a UDP destination');
    }

    return originalSend.apply(this, sendArguments);
  };

  // Named imports such as `import { lookup } from 'node:dns'` otherwise keep the originals.
  syncBuiltinESMExports();
};

let isControllerClaimed = false;

// Claimed by the bootstrap before app code loads, so a bundle cannot lift its own restriction.
export const claimOutboundHostGuardOrThrow = () => {
  if (isControllerClaimed) {
    throw new Error('The outbound host guard is already claimed');
  }

  isControllerClaimed = true;
  install();

  return {
    restrict: (hostPatterns) => {
      allowedHostPatterns = [...hostPatterns];
    },
    lift: () => {
      allowedHostPatterns = null;
    },
  };
};
