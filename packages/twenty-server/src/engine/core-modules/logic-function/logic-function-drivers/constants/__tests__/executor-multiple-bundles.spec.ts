import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';

import { getLambdaBundlePathOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-lambda-bundle-path-or-throw.util';

const EXECUTOR_DIRECTORY_PATH = join(__dirname, '..', 'executor');

const FIRST_BUNDLE = `
globalThis.loadedBundles = [...(globalThis.loadedBundles ?? []), 'first'];

export const main = async () => {
  process.env.WRITTEN_DURING_RUN = 'first';
  setTimeout(() => {
    process.env.WRITTEN_AFTER_RUN = 'first';
  }, 0);

  return { name: 'first', token: process.env.TOKEN };
};

export const callHost = () => fetch('https://declared.example.com/');
`;

const SECOND_BUNDLE = `
import net from 'node:net';

globalThis.loadedBundles = [...(globalThis.loadedBundles ?? []), 'second'];

export const main = async () => ({
  name: 'second',
  environment: Object.fromEntries(
    ['TOKEN', 'ONLY_FIRST', 'WRITTEN_DURING_RUN', 'WRITTEN_AFTER_RUN', 'TWENTY_EGRESS_PROXY_URL', '_X_AMZN_TRACE_ID']
      .map((name) => [name, process.env[name] ?? null]),
  ),
});

export const callHost = () => fetch('https://declared.example.com/');

export const connect = async ({ port }) =>
  new Promise((resolve) => {
    const socket = net.connect({ host: '127.0.0.2', port });

    socket.on('connect', () => {
      socket.destroy();
      resolve('connected');
    });
    socket.on('error', (error) => resolve(error.code));
  });
`;

const BROKEN_BUNDLE = `import './missing-module.mjs';`;

const MISSING_BUNDLE_PATH = getLambdaBundlePathOrThrow('0'.repeat(32));

const getBundlePath = (bundle: string) =>
  getLambdaBundlePathOrThrow(createHash('md5').update(bundle).digest('hex'));

const FIRST_BUNDLE_PATH = getBundlePath(FIRST_BUNDLE);
const SECOND_BUNDLE_PATH = getBundlePath(SECOND_BUNDLE);
const BROKEN_BUNDLE_PATH = getBundlePath(BROKEN_BUNDLE);

const RUN = `
import { handler } from './index.mjs';

const run = ({ handlerName = 'main', params = {}, env = {}, ...event }) =>
  handler({ params, context: {}, env, handlerName, ...event });

const getError = (event) =>
  run(event).then(
    () => null,
    ({ name, message }) => ({ name, message }),
  );
`;

describe('executor with several bundles', () => {
  let executorDirectory: string;

  const runScenario = async (scenario: string) => {
    await fs.writeFile(
      join(executorDirectory, 'scenario.mjs'),
      `${RUN}${scenario}`,
    );

    const { stdout } = await promisify(execFile)(
      process.execPath,
      ['scenario.mjs'],
      { cwd: executorDirectory },
    );

    return JSON.parse(stdout);
  };

  beforeEach(async () => {
    executorDirectory = await fs.mkdtemp(join(tmpdir(), 'executor-bundles-'));

    await fs.cp(EXECUTOR_DIRECTORY_PATH, executorDirectory, {
      recursive: true,
    });
    await fs.mkdir(join(executorDirectory, dirname(FIRST_BUNDLE_PATH)));
    await Promise.all(
      [FIRST_BUNDLE, SECOND_BUNDLE, BROKEN_BUNDLE].map((bundle) =>
        fs.writeFile(join(executorDirectory, getBundlePath(bundle)), bundle),
      ),
    );
  });

  afterEach(async () => {
    await fs.rm(executorDirectory, { recursive: true, force: true });
  });

  it('loads only the requested bundle, once', async () => {
    const result = await runScenario(`
      const first = await run({ bundlePath: '${FIRST_BUNDLE_PATH}' });
      const loadedAfterFirst = globalThis.loadedBundles;
      const second = await run({ bundlePath: '${SECOND_BUNDLE_PATH}' });
      await run({ bundlePath: '${FIRST_BUNDLE_PATH}' });

      console.log(JSON.stringify({
        names: [first.name, second.name],
        loadedAfterFirst,
        loadedAtTheEnd: globalThis.loadedBundles,
      }));
    `);

    expect(result).toEqual({
      names: ['first', 'second'],
      loadedAfterFirst: ['first'],
      loadedAtTheEnd: ['first', 'second'],
    });
  });

  it('gives a function none of the environment of the previous one', async () => {
    const result = await runScenario(`
      const first = await run({
        bundlePath: '${FIRST_BUNDLE_PATH}',
        env: { TOKEN: 'first-token', ONLY_FIRST: 'value' },
      });
      await new Promise((resolve) => setTimeout(resolve, 20));
      const hasLateWrite = process.env.WRITTEN_AFTER_RUN === 'first';
      process.env._X_AMZN_TRACE_ID = 'second-trace';
      const second = await run({
        bundlePath: '${SECOND_BUNDLE_PATH}',
        env: { TOKEN: 'second-token' },
      });

      console.log(JSON.stringify({ first, hasLateWrite, second }));
    `);

    expect(result).toEqual({
      first: { name: 'first', token: 'first-token' },
      hasLateWrite: true,
      second: {
        name: 'second',
        environment: {
          TOKEN: 'second-token',
          ONLY_FIRST: null,
          WRITTEN_DURING_RUN: null,
          WRITTEN_AFTER_RUN: null,
          TWENTY_EGRESS_PROXY_URL: null,
          _X_AMZN_TRACE_ID: 'second-trace',
        },
      },
    });
  });

  it('applies the allowed hosts of the current function only', async () => {
    const result = await runScenario(`
      import net from 'node:net';

      const server = net.createServer((socket) => socket.end());
      await new Promise((resolve) => server.listen(0, '0.0.0.0', resolve));
      const params = { port: server.address().port };

      const connect = (allowedHosts) => run({
        bundlePath: '${SECOND_BUNDLE_PATH}',
        handlerName: 'connect',
        params,
        env: allowedHosts
          ? { TWENTY_ALLOWED_OUTBOUND_HOSTS: JSON.stringify(allowedHosts) }
          : {},
      });
      const runFirst = (allowedHosts) => run({
        bundlePath: '${FIRST_BUNDLE_PATH}',
        env: { TWENTY_ALLOWED_OUTBOUND_HOSTS: JSON.stringify(allowedHosts) },
      });

      await runFirst(['127.0.0.2']);
      const refused = await connect(['other.example.com']);
      await runFirst(['other.example.com']);
      const allowed = await connect(['127.0.0.2']);
      await runFirst(['other.example.com']);
      const unrestricted = await connect(null);
      server.close();

      console.log(JSON.stringify({ refused, allowed, unrestricted }));
    `);

    expect(result).toEqual({
      refused: 'ERR_OUTBOUND_HOST_NOT_ALLOWED',
      allowed: 'connected',
      unrestricted: 'connected',
    });
  });

  it('reaches the egress proxy with the token of the current function only', async () => {
    const result = await runScenario(`
      import http from 'node:http';

      const receivedTokens = [];
      const proxy = http.createServer().on('connect', (request, socket) => {
        receivedTokens.push(
          Buffer.from(request.headers['proxy-authorization'].split(' ')[1], 'base64').toString(),
        );
        socket.end('HTTP/1.1 403 Forbidden\\r\\nContent-Length: 0\\r\\nConnection: close\\r\\n\\r\\n');
      });
      await new Promise((resolve) => proxy.listen(0, '127.0.0.1', resolve));

      const callHost = (bundlePath, token) => getError({
        bundlePath,
        handlerName: 'callHost',
        env: {
          TWENTY_ALLOWED_OUTBOUND_HOSTS: JSON.stringify(['declared.example.com']),
          ...(token
            ? { TWENTY_EGRESS_PROXY_URL: 'http://twenty:' + token + '@127.0.0.1:' + proxy.address().port }
            : {}),
        },
      });

      await callHost('${FIRST_BUNDLE_PATH}', 'first-token');
      await callHost('${SECOND_BUNDLE_PATH}', 'second-token');
      await callHost('${FIRST_BUNDLE_PATH}');
      proxy.close();

      console.log(JSON.stringify(receivedTokens));
    `);

    expect(result).toEqual(['twenty:first-token', 'twenty:second-token']);
  });

  it('warms up without loading any bundle', async () => {
    const result = await runScenario(`
      const data = await handler({ isWarmUp: true, skipsBundle: true });

      console.log(JSON.stringify({ data, loadedBundles: globalThis.loadedBundles ?? [] }));
    `);

    expect(result).toEqual({ data: null, loadedBundles: [] });
  });

  it('reports a missing bundle by name and runs nothing', async () => {
    const result = await runScenario(`
      const error = await getError({ bundlePath: '${MISSING_BUNDLE_PATH}' });

      console.log(JSON.stringify({ error, loadedBundles: globalThis.loadedBundles ?? [] }));
    `);

    expect(result).toEqual({
      error: {
        name: 'LogicFunctionBundleNotInstalledError',
        message: `Logic function bundle is not installed: ${MISSING_BUNDLE_PATH}`,
      },
      loadedBundles: [],
    });
  });

  it('does not report a bundle with a broken import as missing', async () => {
    const { name, message } = await runScenario(`
      console.log(JSON.stringify(await getError({ bundlePath: '${BROKEN_BUNDLE_PATH}' })));
    `);

    expect(name).toBe('Error');
    expect(message).toContain('missing-module.mjs');
  });

  it.each(['../index.mjs', './index.mjs', 'functions/../index.mjs', '', null])(
    'refuses the bundle path %j',
    async (bundlePath) => {
      const { message } = await runScenario(`
        console.log(JSON.stringify(await getError({ bundlePath: ${JSON.stringify(bundlePath)} })));
      `);

      expect(message).toBe(`Invalid logic function bundle path: ${bundlePath}`);
    },
  );
});
