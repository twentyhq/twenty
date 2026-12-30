// In-process only: it stops naive exfiltration, not a determined attacker (see docs).
import { AsyncLocalStorage } from 'node:async_hooks';
import dgram from 'node:dgram';
import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { syncBuiltinESMExports } from 'node:module';
import net from 'node:net';
import { promisify } from 'node:util';

// Captured at load: the bundle shares this realm and could otherwise rewrite them.
const { apply, defineProperty } = Reflect;
const objectCreate = Object.create;
const { isArray } = Array;
const ErrorConstructor = Error;
const PromiseReject = Promise.reject.bind(Promise);
const NumberConstructor = Number;
const { run: runInContext, getStore: getContextStore } =
  AsyncLocalStorage.prototype;
const processNextTick = process.nextTick.bind(process);
const stringToLowerCase = String.prototype.toLowerCase;
const stringStartsWith = String.prototype.startsWith;
const stringEndsWith = String.prototype.endsWith;
const stringSlice = String.prototype.slice;
const { isIP } = net;

const WILDCARD_SUBDOMAIN_PREFIX = '*.';
const EGRESS_PROXY_HINT =
  'on a proxied run, only fetch and the http and https modules reach the network, through the egress proxy';

let allowedHostPatterns = null;
let notAllowedHint = null;
let isInstalled = false;

const MAX_RECORDED_RAW_TCP_PORTS = 20;

const createSocketUsage = () => ({
  rawTcpConnections: 0,
  rawTcpPorts: objectCreate(null),
  rawTcpPortCount: 0,
  udpSends: 0,
  dnsQueries: 0,
});

let socketUsage = createSocketUsage();

// Behind the egress proxy only fetch and the http and https modules reach the network, so their sockets aren't counted.
const httpClientContext = new AsyncLocalStorage();
let httpClientDepth = 0;

const normalizeHost = (host) => {
  let normalizedHost = apply(stringToLowerCase, host, []);

  if (
    normalizedHost[0] === '[' &&
    normalizedHost[normalizedHost.length - 1] === ']'
  ) {
    normalizedHost = apply(stringSlice, normalizedHost, [1, -1]);
  }

  if (normalizedHost[normalizedHost.length - 1] === '.') {
    normalizedHost = apply(stringSlice, normalizedHost, [0, -1]);
  }

  return normalizedHost;
};

const matchesHostPattern = ({ host, pattern }) => {
  if (!apply(stringStartsWith, pattern, [WILDCARD_SUBDOMAIN_PREFIX])) {
    return host === pattern;
  }

  const dottedSuffix = apply(stringSlice, pattern, [
    WILDCARD_SUBDOMAIN_PREFIX.length - 1,
  ]);

  return apply(stringEndsWith, host, [dottedSuffix]);
};

const isHostAllowed = (host) => {
  if (allowedHostPatterns === null) {
    return true;
  }

  if (typeof host !== 'string') {
    return false;
  }

  const normalizedHost = normalizeHost(host);

  for (let index = 0; index < allowedHostPatterns.length; index++) {
    if (
      matchesHostPattern({
        host: normalizedHost,
        pattern: allowedHostPatterns[index],
      })
    ) {
      return true;
    }
  }

  return false;
};

const isLoopbackHost = (host) => {
  const normalizedHost = normalizeHost(host);

  return (
    normalizedHost === 'localhost' ||
    normalizedHost === '::1' ||
    apply(stringStartsWith, normalizedHost, ['127.'])
  );
};

const toPort = (value) => {
  const port = NumberConstructor(value);

  return port >= 0 && port <= 65535 && port % 1 === 0 ? port : 0;
};

// Reads the target without touching the arguments, so an unrestricted connect runs exactly as before.
const readConnectTarget = (connectArguments) => {
  const effectiveArguments = isArray(connectArguments[0])
    ? connectArguments[0]
    : connectArguments;
  const firstArgument = effectiveArguments[0];

  if (typeof firstArgument === 'object' && firstArgument !== null) {
    return typeof firstArgument.path === 'string'
      ? null
      : {
          host:
            typeof firstArgument.host === 'string'
              ? firstArgument.host
              : 'localhost',
          port: toPort(firstArgument.port),
        };
  }

  if (typeof firstArgument === 'string' && !isDigitsOnly(firstArgument)) {
    return null;
  }

  return {
    host:
      typeof effectiveArguments[1] === 'string'
        ? effectiveArguments[1]
        : 'localhost',
    port: toPort(firstArgument),
  };
};

const recordRawTcpConnection = (connectArguments) => {
  if (
    httpClientDepth > 0 ||
    apply(getContextStore, httpClientContext, []) === true
  ) {
    return;
  }

  const target = readConnectTarget(connectArguments);

  if (target === null || isLoopbackHost(target.host)) {
    return;
  }

  socketUsage.rawTcpConnections += 1;

  if (
    socketUsage.rawTcpPorts[target.port] === undefined &&
    socketUsage.rawTcpPortCount < MAX_RECORDED_RAW_TCP_PORTS
  ) {
    socketUsage.rawTcpPorts[target.port] = true;
    socketUsage.rawTcpPortCount += 1;
  }
};

// An unbound socket queues the send and calls send again once bound, so only that call is counted.
const isBoundUdpSocket = (socket) => {
  try {
    socket.address();

    return true;
  } catch {
    return false;
  }
};

const recordUdpSend = ({ socket, sendArguments }) => {
  if (!isBoundUdpSocket(socket)) {
    return;
  }

  for (let index = 1; index < sendArguments.length; index++) {
    if (typeof sendArguments[index] === 'string') {
      if (isLoopbackHost(sendArguments[index])) {
        return;
      }

      break;
    }
  }

  socketUsage.udpSends += 1;
};

// Telemetry never changes what the call does, even if app code broke the objects it reads.
const recordSafely = (record) => {
  try {
    record();
  } catch {
    // Ignored on purpose.
  }
};

const markHttpClientConnections = () => {
  const agentPrototypes = [http.Agent.prototype, https.Agent.prototype];

  for (let index = 0; index < agentPrototypes.length; index++) {
    const agentPrototype = agentPrototypes[index];
    const createConnection = agentPrototype.createConnection;

    agentPrototype.createConnection = function (...connectionArguments) {
      httpClientDepth += 1;

      try {
        return apply(createConnection, this, connectionArguments);
      } finally {
        httpClientDepth -= 1;
      }
    };
  }

  const originalFetch = globalThis.fetch;

  if (typeof originalFetch === 'function') {
    globalThis.fetch = function fetch(...fetchArguments) {
      return apply(runInContext, httpClientContext, [
        true,
        () => apply(originalFetch, undefined, fetchArguments),
      ]);
    };
  }
};

const buildNotAllowedError = (target) => {
  const error = new ErrorConstructor(
    `Outbound connection to ${typeof target === 'string' ? target : 'a non-string host'} is not allowed${notAllowedHint === null ? '' : `: ${notAllowedHint}`}`,
  );

  error.code = 'ERR_OUTBOUND_HOST_NOT_ALLOWED';

  return error;
};

const isDigitsOnly = (value) => {
  if (value.length === 0) {
    return false;
  }

  for (let index = 0; index < value.length; index++) {
    if (value[index] < '0' || value[index] > '9') {
      return false;
    }
  }

  return true;
};

// defineProperty, unlike assignment, ignores setters planted on Object or Array prototypes.
const defineValue = ({ target, key, value }) =>
  defineProperty(target, key, {
    value,
    writable: true,
    enumerable: true,
    configurable: true,
  });

// Read each option once into a prototype-less copy, so the check and Node see the same values.
const snapshotOptions = (options) => {
  const snapshot = objectCreate(null);

  for (const key in options) {
    defineValue({ target: snapshot, key, value: options[key] });
  }

  return snapshot;
};

// net.connect() hands Socket#connect its normalized arguments as an array, tagged
// with an internal symbol, so options are swapped in place rather than in a copy.
const getConnectTarget = (connectArguments) => {
  const effectiveArguments = isArray(connectArguments[0])
    ? connectArguments[0]
    : connectArguments;
  const firstArgument = effectiveArguments[0];
  const secondArgument = effectiveArguments[1];

  if (typeof firstArgument === 'object' && firstArgument !== null) {
    const options = snapshotOptions(firstArgument);

    defineValue({ target: effectiveArguments, key: 0, value: options });

    return {
      isSocketPath: typeof options.path === 'string',
      target:
        typeof options.path === 'string'
          ? options.path
          : (options.host ?? 'localhost'),
      options,
    };
  }

  if (typeof firstArgument === 'string' && !isDigitsOnly(firstArgument)) {
    return { isSocketPath: true, target: firstArgument, options: undefined };
  }

  return {
    isSocketPath: false,
    target: typeof secondArgument === 'string' ? secondArgument : 'localhost',
    options: undefined,
  };
};

// Reads each address once into a copy, so Node connects to exactly the addresses checked here.
const checkLookupAddresses = (lookup) =>
  function (hostname, lookupOptions, callback) {
    return apply(lookup, this, [
      hostname,
      lookupOptions,
      (error, address, family) => {
        if (error) {
          callback(error);

          return;
        }

        const isAddressList = isArray(address);
        const entries = isAddressList ? address : [{ address, family }];
        const checkedEntries = [];

        for (let index = 0; index < entries.length; index++) {
          const entry = entries[index];
          const checkedEntry = objectCreate(null);

          defineValue({
            target: checkedEntry,
            key: 'address',
            value: entry?.address,
          });
          defineValue({
            target: checkedEntry,
            key: 'family',
            value: entry?.family,
          });

          if (
            typeof checkedEntry.address !== 'string' ||
            !isHostAllowed(checkedEntry.address)
          ) {
            callback(buildNotAllowedError(checkedEntry.address));

            return;
          }

          defineValue({
            target: checkedEntries,
            key: index,
            value: checkedEntry,
          });
        }

        if (isAddressList) {
          callback(null, checkedEntries);
        } else {
          callback(null, checkedEntries[0].address, checkedEntries[0].family);
        }
      },
    ]);
  };

const reportNotAllowed = ({ callback, error }) => {
  if (typeof callback === 'function') {
    processNextTick(() => callback(error));

    return undefined;
  }

  throw error;
};

// Reassigning while restricted is refused: Node resolves through whatever dns.lookup holds.
const guardProperty = (target, propertyName, buildGuardedValue) => {
  let currentValue = target[propertyName];
  const guardedValue = buildGuardedValue(() => currentValue);

  defineProperty(target, propertyName, {
    configurable: false,
    enumerable: true,
    get: () => guardedValue,
    set: (value) => {
      if (allowedHostPatterns !== null) {
        throw buildNotAllowedError(`a replaced ${propertyName}`);
      }

      currentValue = value;
    },
  });

  return guardedValue;
};

const install = () => {
  if (isInstalled) {
    return;
  }

  isInstalled = true;

  const guardedLookup = guardProperty(
    dns,
    'lookup',
    (getLookup) =>
      function (...lookupArguments) {
        if (!isHostAllowed(lookupArguments[0])) {
          return reportNotAllowed({
            callback: lookupArguments[lookupArguments.length - 1],
            error: buildNotAllowedError(lookupArguments[0]),
          });
        }

        return apply(getLookup(), this, lookupArguments);
      },
  );

  const guardedPromisesLookup = guardProperty(
    dns.promises,
    'lookup',
    (getLookup) =>
      async function (...lookupArguments) {
        if (!isHostAllowed(lookupArguments[0])) {
          throw buildNotAllowedError(lookupArguments[0]);
        }

        return apply(getLookup(), this, lookupArguments);
      },
  );

  // Node's private metadata makes promisify(dns.lookup) resolve to { address, family };
  // the wrapper lacks it, so point promisify at the guarded promise version instead.
  defineProperty(guardedLookup, promisify.custom, {
    value: guardedPromisesLookup,
  });

  guardProperty(
    net.Socket.prototype,
    'connect',
    (getConnect) =>
      function (...connectArguments) {
        if (allowedHostPatterns === null) {
          recordSafely(() => recordRawTcpConnection(connectArguments));

          return apply(getConnect(), this, connectArguments);
        }

        const { isSocketPath, target, options } =
          getConnectTarget(connectArguments);

        // Node resolves a name through a custom lookup, so the addresses it returns decide where the socket goes.
        const isResolvedByCustomLookup =
          typeof options?.lookup === 'function' &&
          options.lookup !== guardedLookup &&
          typeof target === 'string' &&
          isIP(target) === 0;

        if (
          isSocketPath ||
          (!isResolvedByCustomLookup && !isHostAllowed(target))
        ) {
          const error = buildNotAllowedError(target);

          processNextTick(() => this.destroy(error));

          return this;
        }

        if (isResolvedByCustomLookup) {
          defineValue({
            target: options,
            key: 'lookup',
            value: checkLookupAddresses(options.lookup),
          });
        }

        return apply(getConnect(), this, connectArguments);
      },
  );

  // Resolver queries name an arbitrary host, which is enough to send data out.
  const resolverTargets = [
    dns,
    dns.promises,
    dns.Resolver.prototype,
    dns.promises.Resolver.prototype,
  ];

  for (
    let targetIndex = 0;
    targetIndex < resolverTargets.length;
    targetIndex++
  ) {
    const resolverTarget = resolverTargets[targetIndex];
    const methodNames = Object.getOwnPropertyNames(resolverTarget);

    for (let nameIndex = 0; nameIndex < methodNames.length; nameIndex++) {
      const methodName = methodNames[nameIndex];

      if (
        !(
          apply(stringStartsWith, methodName, ['resolve']) ||
          methodName === 'reverse'
        ) ||
        typeof resolverTarget[methodName] !== 'function'
      ) {
        continue;
      }

      guardProperty(
        resolverTarget,
        methodName,
        (getMethod) =>
          function (...methodArguments) {
            if (allowedHostPatterns === null) {
              socketUsage.dnsQueries += 1;
            }

            if (!isHostAllowed(methodArguments[0])) {
              const error = buildNotAllowedError(methodArguments[0]);
              const callback = methodArguments[methodArguments.length - 1];

              return typeof callback === 'function'
                ? reportNotAllowed({ callback, error })
                : PromiseReject(error);
            }

            return apply(getMethod(), this, methodArguments);
          },
      );
    }
  }

  guardProperty(
    dgram.Socket.prototype,
    'send',
    (getSend) =>
      function (...sendArguments) {
        if (allowedHostPatterns !== null) {
          throw buildNotAllowedError('a UDP destination');
        }

        recordSafely(() => recordUdpSend({ socket: this, sendArguments }));

        return apply(getSend(), this, sendArguments);
      },
  );

  markHttpClientConnections();

  // Named imports such as `import { lookup } from 'node:dns'` otherwise keep the originals.
  syncBuiltinESMExports();
};

const copyHostPatterns = (hostPatterns) => {
  const copiedHostPatterns = objectCreate(null);
  let length = 0;

  for (; length < hostPatterns.length; length++) {
    defineValue({
      target: copiedHostPatterns,
      key: length,
      value: hostPatterns[length],
    });
  }

  defineValue({ target: copiedHostPatterns, key: 'length', value: length });

  return copiedHostPatterns;
};

let isControllerClaimed = false;

// Claimed by the bootstrap before app code loads, so a bundle cannot lift its own restriction.
export const claimOutboundHostGuardOrThrow = () => {
  if (isControllerClaimed) {
    throw new ErrorConstructor('The outbound host guard is already claimed');
  }

  isControllerClaimed = true;
  install();

  return {
    restrict: (hostPatterns) => {
      allowedHostPatterns = copyHostPatterns(hostPatterns);
      notAllowedHint = null;
    },
    restrictToEgressProxy: (egressProxyHosts) => {
      allowedHostPatterns = copyHostPatterns(egressProxyHosts);
      notAllowedHint = EGRESS_PROXY_HINT;
    },
    lift: () => {
      allowedHostPatterns = null;
    },
    // Raw TCP, UDP and resolver queries an unrestricted run made, which fail once it runs behind the egress proxy.
    takeSocketUsage: () => {
      const { rawTcpConnections, rawTcpPorts, udpSends, dnsQueries } =
        socketUsage;
      const recordedRawTcpPorts = [];

      for (const port in rawTcpPorts) {
        defineValue({
          target: recordedRawTcpPorts,
          key: recordedRawTcpPorts.length,
          value: NumberConstructor(port),
        });
      }

      socketUsage = createSocketUsage();

      return {
        rawTcpConnections,
        rawTcpPorts: recordedRawTcpPorts,
        udpSends,
        dnsQueries,
      };
    },
  };
};
