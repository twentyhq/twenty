import { randomUUID } from 'crypto';

import {
  GenericContainer,
  type StartedTestContainer,
  Wait,
} from 'testcontainers';

const FLOCI_IMAGE =
  'floci/floci:2.6.0@sha256:8e4febf54c41f18b68d7970e81143fea68ed5f50c54688fae0f23a122587a7b5';
const FLOCI_PORT = 4566;
const DOCKER_SOCKET_PATH = '/var/run/docker.sock';

type FlociServer = {
  endpoint: string;
  stop: () => Promise<void>;
};

export const startFlociContainer = async (): Promise<FlociServer> => {
  const container: StartedTestContainer = await new GenericContainer(
    FLOCI_IMAGE,
  )
    .withEnvironment({
      FLOCI_DOCKER_RESOURCE_NAMESPACE: `twenty-test-${randomUUID().slice(0, 8)}`,
    })
    .withBindMounts([
      { source: DOCKER_SOCKET_PATH, target: DOCKER_SOCKET_PATH, mode: 'rw' },
    ])
    .withExposedPorts(FLOCI_PORT)
    .withWaitStrategy(Wait.forHttp('/_floci/health', FLOCI_PORT))
    .start();

  return {
    endpoint: `http://${container.getHost()}:${container.getMappedPort(FLOCI_PORT)}`,
    stop: async () => {
      await container.stop();
    },
  };
};
