import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

import { PREBUILT_BUNDLE_FILE_NAME } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';
import { extractExecutorOutboundRefusals } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/extract-executor-outbound-refusals.util';

// This spec lives outside executor/ because that folder is copied whole into the Lambda zip.
const EXECUTOR_DIRECTORY_PATH = join(__dirname, '..', 'executor');

const PREBUILT_BUNDLE = `
import dgram from 'node:dgram';
import dns from 'node:dns';
import net from 'node:net';

globalThis.bundleEvaluationCount = (globalThis.bundleEvaluationCount ?? 0) + 1;
globalThis.handlerCallCount = 0;

const variableReadAtModuleScope = process.env.MY_VARIABLE;

export const main = async (params) => {
  globalThis.handlerCallCount += 1;

  return { params, variableReadAtModuleScope };
};

export const fetchUndeclaredHost = async () => {
  await fetch('https://undeclared.example.com/');
};

export const fetchUndeclaredHostOverPlainHttp = async () =>
  (await fetch('http://undeclared.example.com/')).status;

const ignoreFailure = async (attempt) => {
  try {
    await attempt();
  } catch {
    // Only the refusals matter here.
  }
};

export const attemptUndeclaredConnections = async () => {
  for (let attempt = 0; attempt < 2; attempt++) {
    await ignoreFailure(() =>
      net.connect({ host: '127.0.0.1', port: 9 }).on('error', () => {}).destroy(),
    );
  }

  const udpSocket = dgram.createSocket('udp4');

  await ignoreFailure(
    () =>
      new Promise((resolve, reject) =>
        udpSocket.send('metric:1|c', 8125, '192.0.2.1', (error) =>
          error ? reject(error) : resolve(),
        ),
      ),
  );
  udpSocket.close();
  await ignoreFailure(() => new dns.promises.Resolver().resolve4('example.invalid'));

  return null;
};
`;

const SCENARIO = `
import { handler } from './index.mjs';

const warmUpResult = await handler({
  isWarmUp: true,
  env: { MY_VARIABLE: 'warm-up-value' },
});
const handlerCallCountAfterWarmUp = globalThis.handlerCallCount;
const isVariableSetAfterWarmUp = 'MY_VARIABLE' in process.env;

const executionResult = await handler({
  params: { recordId: 'record-id' },
  context: {},
  env: { MY_VARIABLE: 'execution-value' },
  handlerName: 'main',
});

console.log(
  JSON.stringify({
    warmUpResult,
    handlerCallCountAfterWarmUp,
    isVariableSetAfterWarmUp,
    executionResult,
    handlerCallCountAfterExecution: globalThis.handlerCallCount,
    bundleEvaluationCount: globalThis.bundleEvaluationCount,
    isVariableSetAfterExecution: 'MY_VARIABLE' in process.env,
  }),
);
`;

const REFUSED_FETCH_SCENARIO = `
import { handler } from './index.mjs';

try {
  await handler({
    params: {},
    context: {},
    env: { TWENTY_ALLOWED_OUTBOUND_HOSTS: JSON.stringify(['api.twenty.com']) },
    handlerName: 'fetchUndeclaredHost',
  });
} catch (error) {
  console.log(JSON.stringify({ name: error.name, message: error.message }));
}
`;

const REFUSED_CONNECTIONS_SCENARIO = `
import { handler } from './index.mjs';

await handler({
  params: {},
  context: {},
  env: { TWENTY_ALLOWED_OUTBOUND_HOSTS: JSON.stringify(['api.twenty.com']) },
  handlerName: 'attemptUndeclaredConnections',
});
`;

const WARM_RELAY_SCENARIO = `
import http from 'node:http';

import { handler } from './index.mjs';

const refusingProxy = http
  .createServer()
  .on('connect', (request, socket) =>
    socket.end('HTTP/1.1 403 Forbidden\\r\\nContent-Length: 0\\r\\nConnection: close\\r\\n\\r\\n'),
  );

await new Promise((resolve) => refusingProxy.listen(0, '127.0.0.1', resolve));

const runFetchUndeclaredHost = async (env) => {
  try {
    await handler({ params: {}, context: {}, env, handlerName: 'fetchUndeclaredHost' });
  } catch (error) {
    return error.message;
  }
};

const allowedOutboundHosts = JSON.stringify(['api.twenty.com']);

const proxiedRunErrorMessage = await runFetchUndeclaredHost({
  TWENTY_ALLOWED_OUTBOUND_HOSTS: allowedOutboundHosts,
  TWENTY_EGRESS_PROXY_URL:
    'http://twenty:token@127.0.0.1:' + refusingProxy.address().port,
});
const directRunErrorMessage = await runFetchUndeclaredHost({
  TWENTY_ALLOWED_OUTBOUND_HOSTS: allowedOutboundHosts,
});
const directRunPlainHttpStatus = await handler({
  params: {},
  context: {},
  env: { TWENTY_ALLOWED_OUTBOUND_HOSTS: allowedOutboundHosts },
  handlerName: 'fetchUndeclaredHostOverPlainHttp',
});

refusingProxy.close();

console.log(
  JSON.stringify({
    proxiedRunErrorMessage,
    directRunErrorMessage,
    directRunPlainHttpStatus,
  }),
);
`;

describe('executor handler', () => {
  let executorDirectory: string;

  beforeEach(async () => {
    executorDirectory = await fs.mkdtemp(join(tmpdir(), 'executor-handler-'));

    await fs.cp(EXECUTOR_DIRECTORY_PATH, executorDirectory, {
      recursive: true,
    });
    await fs.writeFile(
      join(executorDirectory, PREBUILT_BUNDLE_FILE_NAME),
      PREBUILT_BUNDLE,
    );
    await fs.writeFile(join(executorDirectory, 'scenario.mjs'), SCENARIO);
    await fs.writeFile(
      join(executorDirectory, 'refused-fetch-scenario.mjs'),
      REFUSED_FETCH_SCENARIO,
    );
    await fs.writeFile(
      join(executorDirectory, 'warm-relay-scenario.mjs'),
      WARM_RELAY_SCENARIO,
    );
    await fs.writeFile(
      join(executorDirectory, 'refused-connections-scenario.mjs'),
      REFUSED_CONNECTIONS_SCENARIO,
    );
  });

  afterEach(async () => {
    await fs.rm(executorDirectory, { recursive: true, force: true });
  });

  it('loads the bundle on warm-up without running its handler, then reuses it', async () => {
    const { MY_VARIABLE: _unsetVariable, ...envWithoutVariable } = process.env;

    const { stdout } = await promisify(execFile)(
      process.execPath,
      ['scenario.mjs'],
      { cwd: executorDirectory, env: envWithoutVariable },
    );

    expect(JSON.parse(extractExecutorOutboundRefusals(stdout).logs)).toEqual({
      warmUpResult: null,
      handlerCallCountAfterWarmUp: 0,
      isVariableSetAfterWarmUp: false,
      executionResult: {
        params: { recordId: 'record-id' },
        variableReadAtModuleScope: 'warm-up-value',
      },
      handlerCallCountAfterExecution: 1,
      bundleEvaluationCount: 1,
      isVariableSetAfterExecution: false,
    });
  });

  it('reports the refused host when the outbound host guard fails a fetch', async () => {
    const { stdout } = await promisify(execFile)(
      process.execPath,
      ['refused-fetch-scenario.mjs'],
      { cwd: executorDirectory },
    );

    expect(JSON.parse(extractExecutorOutboundRefusals(stdout).logs)).toEqual({
      name: 'TypeError',
      message:
        'fetch failed; caused by Error [ERR_OUTBOUND_HOST_NOT_ALLOWED]: Outbound connection to undeclared.example.com is not allowed',
    });
  });

  it('logs the host the egress proxy refused, and why a later run without the proxy could not reach it', async () => {
    const { stdout, stderr } = await promisify(execFile)(
      process.execPath,
      ['warm-relay-scenario.mjs'],
      { cwd: executorDirectory },
    );

    const relayRefusalMessage =
      'fetch failed; caused by Error: Request was cancelled.; caused by AbortError [UND_ERR_ABORTED]: Proxy response (403) !== 200 when HTTP Tunneling';

    expect(JSON.parse(extractExecutorOutboundRefusals(stdout).logs)).toEqual({
      proxiedRunErrorMessage: relayRefusalMessage,
      directRunErrorMessage: relayRefusalMessage,
      directRunPlainHttpStatus: 403,
    });
    expect(stderr.split('\n')).toEqual(
      expect.arrayContaining([
        'Egress relay could not reach undeclared.example.com:443: the egress proxy answered 403 Forbidden',
        ...[443, 80].map(
          (port) =>
            `Egress relay could not reach undeclared.example.com:${port}: Error [ERR_OUTBOUND_HOST_NOT_ALLOWED]: Outbound connection to undeclared.example.com is not allowed`,
        ),
      ]),
    );
  });

  it('reports the connections the outbound host guard refused during a run', async () => {
    const { stdout } = await promisify(execFile)(
      process.execPath,
      ['refused-connections-scenario.mjs'],
      { cwd: executorDirectory },
    );

    expect(extractExecutorOutboundRefusals(stdout)).toEqual({
      logs: '',
      outboundRefusals: {
        count: 4,
        targets: ['127.0.0.1', 'a UDP destination', 'example.invalid'],
      },
    });
  });
});
