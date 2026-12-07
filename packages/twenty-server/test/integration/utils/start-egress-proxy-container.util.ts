import { join } from 'path';

import {
  GenericContainer,
  type StartedTestContainer,
  Wait,
} from 'testcontainers';

const EGRESS_PROXY_PORT = 3128;
const REPOSITORY_ROOT = join(__dirname, '..', '..', '..', '..', '..');

export type EgressProxyLogEvent = {
  event: 'opened' | 'closed' | 'refused';
  workspaceId: string | null;
  logicFunctionId: string | null;
  host?: string;
  target?: string | null;
  reason?: string;
};

type EgressProxyServer = {
  url: string;
  logEvents: EgressProxyLogEvent[];
  stop: () => Promise<void>;
};

// Built from the proxy's own Dockerfile, so the image itself is under test; Floci's Lambda containers share its network.
export const startEgressProxyContainer = async ({
  tokenPublicKey,
}: {
  tokenPublicKey: string;
}): Promise<EgressProxyServer> => {
  const image = await GenericContainer.fromDockerfile(
    REPOSITORY_ROOT,
    'packages/twenty-egress-proxy/Dockerfile',
  ).build();

  const container: StartedTestContainer = await image
    .withEnvironment({ EGRESS_PROXY_TOKEN_PUBLIC_KEYS: tokenPublicKey })
    .withExposedPorts(EGRESS_PROXY_PORT)
    .withWaitStrategy(Wait.forHttp('/health', EGRESS_PROXY_PORT))
    .start();

  const logEvents: EgressProxyLogEvent[] = [];

  (await container.logs()).on('data', (chunk: Buffer | string) => {
    for (const line of chunk.toString().split('\n')) {
      try {
        logEvents.push(JSON.parse(line));
      } catch {
        continue;
      }
    }
  });

  const [networkName] = container.getNetworkNames();

  return {
    url: `http://${container.getIpAddress(networkName)}:${EGRESS_PROXY_PORT}`,
    logEvents,
    stop: async () => {
      await container.stop();
    },
  };
};
