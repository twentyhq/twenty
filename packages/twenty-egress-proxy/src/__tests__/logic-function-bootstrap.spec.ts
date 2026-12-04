import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { signEgressProxyToken } from 'twenty-shared/logic-function';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createEgressProxyServer } from '../create-egress-proxy-server';
import { type EgressProxyLogEvent } from '../types/egress-proxy-log-event.type';
import { listenOnRandomPort } from './utils/listen-on-random-port';

const EXECUTOR_DIRECTORY_PATH = fileURLToPath(
  new URL(
    '../../../twenty-server/src/engine/core-modules/logic-function/logic-function-drivers/constants/executor',
    import.meta.url,
  ),
);

const PREBUILT_BUNDLE = `
export const main = async ({ upstreamPort }) => {
  for (const host of ['api.example.test', 'other.example.test']) {
    await fetch('https://' + host + ':' + upstreamPort).catch(() => null);
  }

  return null;
};
`;

const SCENARIO = `
import { handler } from './index.mjs';

const { egressProxyUrl, upstreamPort } = JSON.parse(process.argv[2]);

await handler({
  params: { upstreamPort },
  context: {},
  env: {
    TWENTY_EGRESS_PROXY_URL: egressProxyUrl,
    TWENTY_ALLOWED_OUTBOUND_HOSTS: JSON.stringify(['api.example.test']),
  },
  handlerName: 'main',
});
`;

const RUN_IDENTITY = {
  workspaceId: 'workspace-id',
  logicFunctionId: 'logic-function-id',
};

describe('logic function bootstrap through the egress proxy', () => {
  let executorDirectory: string;
  let proxyServer: ReturnType<typeof createEgressProxyServer>;
  let upstreamServer: ReturnType<typeof createServer>;

  beforeEach(async () => {
    executorDirectory = await fs.mkdtemp(join(tmpdir(), 'egress-proxy-e2e-'));
    await fs.cp(EXECUTOR_DIRECTORY_PATH, executorDirectory, {
      recursive: true,
    });
    await fs.writeFile(
      join(executorDirectory, 'prebuilt-logic-function.mjs'),
      PREBUILT_BUNDLE,
    );
    await fs.writeFile(join(executorDirectory, 'scenario.mjs'), SCENARIO);
  });

  afterEach(async () => {
    proxyServer.close();
    upstreamServer.close();
    await fs.rm(executorDirectory, { recursive: true, force: true });
  });

  it("reaches only the app's declared hosts, and logs each connection with its run", async () => {
    upstreamServer = createServer((socket) =>
      socket.on('data', () => socket.destroy()),
    );

    const upstreamPort = await listenOnRandomPort(upstreamServer);
    const { privateKey, publicKey } = await crypto.subtle.generateKey(
      'Ed25519',
      false,
      ['sign', 'verify'],
    );
    const logEvents: EgressProxyLogEvent[] = [];

    proxyServer = createEgressProxyServer({
      tokenPublicKeys: [publicKey],
      allowedPort: upstreamPort,
      idleTimeoutMs: 60_000,
      lookupAddresses: async () => ['127.0.0.1'],
      isAllowedAddress: () => true,
      log: (logEvent) => logEvents.push(logEvent),
    });

    const proxyPort = await listenOnRandomPort(proxyServer);
    const token = await signEgressProxyToken({
      claims: {
        ...RUN_IDENTITY,
        allowedOutboundHosts: ['api.example.test'],
        exp: Math.floor(Date.now() / 1_000) + 60,
      },
      privateKey,
    });

    await promisify(execFile)(
      process.execPath,
      [
        'scenario.mjs',
        JSON.stringify({
          egressProxyUrl: `http://twenty:${token}@127.0.0.1:${proxyPort}`,
          upstreamPort,
        }),
      ],
      { cwd: executorDirectory },
    );

    expect(logEvents).toEqual([
      expect.objectContaining({
        event: 'opened',
        ...RUN_IDENTITY,
        host: 'api.example.test',
      }),
      expect.objectContaining({
        event: 'closed',
        ...RUN_IDENTITY,
        host: 'api.example.test',
        closeReason: 'ended',
      }),
      expect.objectContaining({
        event: 'refused',
        reason: 'host-not-allowed',
        ...RUN_IDENTITY,
        target: `other.example.test:${upstreamPort}`,
      }),
    ]);
  });
});
