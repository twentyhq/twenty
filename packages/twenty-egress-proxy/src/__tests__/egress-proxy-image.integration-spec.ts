import { once } from 'node:events';
import { connect } from 'node:net';
import { fileURLToPath } from 'node:url';

import {
  GenericContainer,
  type StartedTestContainer,
  Wait,
} from 'testcontainers';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const REPOSITORY_ROOT = fileURLToPath(new URL('../../../../', import.meta.url));
const EGRESS_PROXY_PORT = 3128;
const IMAGE_BUILD_TIMEOUT_MS = 900_000;

// Behaviour is covered against a local proxy; this only checks the shipped image builds, starts and enforces tokens.
describe('Egress proxy image (integration)', () => {
  let container: StartedTestContainer;
  let proxyHost: string;
  let proxyPort: number;

  beforeAll(async () => {
    const { publicKey } = await crypto.subtle.generateKey('Ed25519', true, [
      'sign',
      'verify',
    ]);
    const image = await GenericContainer.fromDockerfile(
      REPOSITORY_ROOT,
      'packages/twenty-egress-proxy/Dockerfile',
    ).build();

    container = await image
      .withEnvironment({
        EGRESS_PROXY_TOKEN_PUBLIC_KEYS: Buffer.from(
          await crypto.subtle.exportKey('spki', publicKey),
        ).toString('base64'),
      })
      .withExposedPorts(EGRESS_PROXY_PORT)
      .withWaitStrategy(Wait.forHttp('/health', EGRESS_PROXY_PORT))
      .start();
    proxyHost = container.getHost();
    proxyPort = container.getMappedPort(EGRESS_PROXY_PORT);
  }, IMAGE_BUILD_TIMEOUT_MS);

  afterAll(async () => {
    await container?.stop();
  });

  it('answers health checks', async () => {
    const response = await fetch(`http://${proxyHost}:${proxyPort}/health`);

    expect(response.status).toBe(200);
  });

  it('asks for credentials before opening a tunnel', async () => {
    const socket = connect({ host: proxyHost, port: proxyPort });

    socket.write(
      'CONNECT twenty.com:443 HTTP/1.1\r\nHost: twenty.com:443\r\n\r\n',
    );

    const [response]: Buffer[] = await once(socket, 'data');

    socket.destroy();

    expect(response.toString().split('\r\n')[0]).toBe(
      'HTTP/1.1 407 Proxy Authentication Required',
    );
  });
});
