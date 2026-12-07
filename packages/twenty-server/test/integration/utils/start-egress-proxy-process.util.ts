import { execFile, spawn } from 'child_process';
import { once } from 'events';
import { type AddressInfo, createServer } from 'net';
import { join } from 'path';
import { promisify } from 'util';

import { isNonEmptyString } from '@sniptt/guards';
import { getContainerRuntimeClient } from 'testcontainers';

const EGRESS_PROXY_PACKAGE_PATH = join(
  __dirname,
  '..',
  '..',
  '..',
  '..',
  'twenty-egress-proxy',
);
const HEALTH_CHECK_ATTEMPTS = 50;
const HEALTH_CHECK_INTERVAL_MS = 200;

export type EgressProxyLogEvent = {
  event: 'opened' | 'closed' | 'refused';
  workspaceId: string | null;
  logicFunctionId: string | null;
  host?: string;
  target?: string | null;
  reason?: string;
};

type EgressProxyProcess = {
  url: string;
  logEvents: EgressProxyLogEvent[];
  stop: () => Promise<void>;
};

const findFreePort = async (): Promise<number> => {
  const server = createServer().listen(0);

  await once(server, 'listening');

  const { port } = server.address() as AddressInfo;

  server.close();

  return port;
};

// Floci's Lambdas run in containers on the default bridge network, so they reach this process through its gateway.
const getDockerHostAddress = async (): Promise<string> => {
  const containerRuntimeClient = await getContainerRuntimeClient();

  if (
    containerRuntimeClient.info.containerRuntime.operatingSystem.includes(
      'Docker Desktop',
    )
  ) {
    return 'host.docker.internal';
  }

  const bridgeNetwork = await containerRuntimeClient.network
    .getById('bridge')
    .inspect();
  const gateway = bridgeNetwork.IPAM?.Config?.[0]?.Gateway;

  if (!isNonEmptyString(gateway)) {
    throw new Error('Docker bridge network has no gateway address');
  }

  return gateway;
};

const waitUntilHealthy = async (port: number) => {
  for (let attempt = 0; attempt < HEALTH_CHECK_ATTEMPTS; attempt++) {
    const isHealthy = await fetch(`http://127.0.0.1:${port}/health`).then(
      (response) => response.ok,
      () => false,
    );

    if (isHealthy) {
      return;
    }

    await new Promise((resolve) =>
      setTimeout(resolve, HEALTH_CHECK_INTERVAL_MS),
    );
  }

  throw new Error(`Egress proxy did not answer health checks on port ${port}`);
};

// Runs the proxy's real bundle, built from source, as a local process the Lambdas can reach.
export const startEgressProxyProcess = async ({
  tokenPublicKey,
}: {
  tokenPublicKey: string;
}): Promise<EgressProxyProcess> => {
  await promisify(execFile)('npx', ['vite', 'build'], {
    cwd: EGRESS_PROXY_PACKAGE_PATH,
  });

  const port = await findFreePort();
  const egressProxy = spawn(process.execPath, ['dist/main.mjs'], {
    cwd: EGRESS_PROXY_PACKAGE_PATH,
    env: {
      PATH: process.env.PATH,
      EGRESS_PROXY_TOKEN_PUBLIC_KEYS: tokenPublicKey,
      EGRESS_PROXY_PORT: String(port),
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const logEvents: EgressProxyLogEvent[] = [];
  let unfinishedLine = '';

  egressProxy.stdout.on('data', (chunk: Buffer) => {
    const lines = (unfinishedLine + chunk.toString()).split('\n');

    unfinishedLine = lines.pop() ?? '';

    for (const line of lines) {
      logEvents.push(JSON.parse(line));
    }
  });

  await waitUntilHealthy(port);

  return {
    url: `http://${await getDockerHostAddress()}:${port}`,
    logEvents,
    stop: async () => {
      if (egressProxy.exitCode !== null) {
        return;
      }

      egressProxy.kill('SIGKILL');
      await once(egressProxy, 'exit');
    },
  };
};
