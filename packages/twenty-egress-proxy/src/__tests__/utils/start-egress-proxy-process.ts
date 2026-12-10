import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp } from 'node:fs/promises';
import { get } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

import { signEgressProxyToken } from 'twenty-shared/logic-function';
import { build } from 'vite';

import { listenOnRandomPort } from './listen-on-random-port';
import { RUN_IDENTITY } from './start-egress-proxy';

const PACKAGE_ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const STARTUP_TIMEOUT_MS = 10_000;

export type ProcessExit = { code: number | null; signal: string | null };

export type EgressProxyProcess = {
  port: number;
  logEvents: Record<string, unknown>[];
  signToken: (allowedOutboundHosts: string[]) => Promise<string>;
  exited: Promise<ProcessExit>;
  isRunning: () => boolean;
  readStderr: () => string;
  stop: () => Promise<void>;
  writeToStdin: (line: string) => void;
};

// Builds the proxy the way its image does, so the child process runs the shipped bundle.
export const buildEgressProxy = async (): Promise<string> => {
  const outDir = await mkdtemp(join(tmpdir(), 'twenty-egress-proxy-'));

  await build({
    configFile: join(PACKAGE_ROOT, 'vite.config.ts'),
    build: { outDir },
    logLevel: 'silent',
  });

  return join(outDir, 'main.mjs');
};

const findFreePort = async (): Promise<number> => {
  const server = createServer();
  const port = await listenOnRandomPort(server);

  server.close();
  await once(server, 'close');

  return port;
};

export const getHealthStatusCode = (port: number): Promise<number | null> =>
  new Promise((resolve) => {
    const request = get(
      { host: '127.0.0.1', port, path: '/health', agent: false },
      (response) => {
        response.resume();
        resolve(response.statusCode ?? null);
      },
    );

    request.on('error', () => resolve(null));
  });

export const startEgressProxyProcess = async ({
  mainPath,
  internalTargets,
  nodeArguments = [],
}: {
  mainPath: string;
  internalTargets: string[];
  nodeArguments?: string[];
}): Promise<EgressProxyProcess> => {
  const { privateKey, publicKey } = await crypto.subtle.generateKey(
    'Ed25519',
    true,
    ['sign', 'verify'],
  );
  const port = await findFreePort();
  const logEvents: Record<string, unknown>[] = [];
  const stderrChunks: Buffer[] = [];

  const child = spawn(process.execPath, [...nodeArguments, mainPath], {
    env: {
      PATH: process.env.PATH,
      EGRESS_PROXY_TOKEN_PUBLIC_KEYS: Buffer.from(
        await crypto.subtle.exportKey('spki', publicKey),
      ).toString('base64'),
      EGRESS_PROXY_PORT: String(port),
      EGRESS_PROXY_INTERNAL_TARGETS: internalTargets.join(','),
    },
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  const exited = new Promise<ProcessExit>((resolve) =>
    child.once('exit', (code, signal) => resolve({ code, signal })),
  );

  createInterface({ input: child.stdout }).on('line', (line) =>
    logEvents.push(JSON.parse(line)),
  );
  child.stderr.on('data', (chunk: Buffer) => stderrChunks.push(chunk));
  // A test may write to a proxy that already exited.
  child.stdin.on('error', () => undefined);

  const isRunning = () => child.exitCode === null && child.signalCode === null;

  const startedAt = Date.now();

  while ((await getHealthStatusCode(port)) !== 200) {
    if (!isRunning() || Date.now() - startedAt > STARTUP_TIMEOUT_MS) {
      child.kill('SIGKILL');
      throw new Error(
        `Egress proxy did not start: ${Buffer.concat(stderrChunks).toString()}`,
      );
    }

    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  return {
    port,
    logEvents,
    signToken: (allowedOutboundHosts) =>
      signEgressProxyToken({
        claims: {
          ...RUN_IDENTITY,
          allowedOutboundHosts,
          exp: Math.floor(Date.now() / 1_000) + 600,
        },
        privateKey,
      }),
    exited,
    isRunning,
    readStderr: () => Buffer.concat(stderrChunks).toString(),
    stop: async () => {
      if (isRunning()) {
        child.kill('SIGKILL');
        await exited;
      }
    },
    writeToStdin: (line) => child.stdin.write(`${line}\n`),
  };
};
