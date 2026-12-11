import { once } from 'events';
import { type AddressInfo, createServer } from 'net';

import { isNonEmptyString } from '@sniptt/guards';
import { getContainerRuntimeClient } from 'testcontainers';

// What the egress proxy answers a CONNECT to a host the run's token does not allow.
const HOST_NOT_ALLOWED_RESPONSE =
  'HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n';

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

export const startRefusingEgressProxy = async (): Promise<{
  url: string;
  stop: () => Promise<void>;
}> => {
  const server = createServer((socket) => {
    socket.on('error', () => undefined);
    socket.once('data', () => socket.end(HOST_NOT_ALLOWED_RESPONSE));
  });

  server.listen(0, '0.0.0.0');
  await once(server, 'listening');

  return {
    // Functions run in containers, so they reach this process at the Docker host's address.
    url: `http://${await getDockerHostAddress()}:${(server.address() as AddressInfo).port}`,
    stop: async () => {
      server.close();
      await once(server, 'close');
    },
  };
};
