import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

import { PREBUILT_BUNDLE_FILE_NAME } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';

// This spec lives outside executor/ because that folder is copied whole into the Lambda zip.
const EXECUTOR_DIRECTORY_PATH = join(__dirname, '..', 'executor');

const PREBUILT_BUNDLE = `
import https from 'node:https';

const keptAgent = new https.Agent({ keepAlive: true });

const describeFetch = (url) =>
  fetch(url).then(
    (response) => response.text(),
    () => 'failed',
  );

const describeKeptAgentGet = (url) =>
  new Promise((resolve) =>
    https
      .get(url, { agent: keptAgent }, (response) => {
        response.resume();
        resolve('ok');
      })
      .on('error', () => resolve('failed')),
  );

export const main = async ({ internalApiUrl }) => ({
  externalHost: await describeFetch('https://api.example.com/'),
  keptAgent: await describeKeptAgentGet('https://kept-agent.example.com/'),
  internalApi: await describeFetch(internalApiUrl),
});
`;

const SCENARIO = `
import http from 'node:http';

import { handler } from './index.mjs';

const proxyRequests = [];
const proxy = http
  .createServer((request, response) => response.writeHead(403).end())
  .on('connect', (request, socket) => {
    proxyRequests.push({
      target: request.url,
      proxyAuthorization: request.headers['proxy-authorization'],
    });
    socket.end('HTTP/1.1 403 Forbidden\\r\\n\\r\\n');
  });
const internalApi = http.createServer((request, response) =>
  response.end('internal'),
);

await new Promise((resolve) => proxy.listen(0, '127.0.0.1', resolve));
await new Promise((resolve) => internalApi.listen(0, '127.0.0.1', resolve));

const internalApiUrl = 'http://localhost:' + internalApi.address().port;
const invoke = (env) =>
  handler({ params: { internalApiUrl }, context: {}, env, handlerName: 'main' });

const invokeThroughProxy = (token) =>
  invoke({
    TWENTY_EGRESS_PROXY_URL:
      'http://twenty:' + token + '@127.0.0.1:' + proxy.address().port,
    TWENTY_ALLOWED_OUTBOUND_HOSTS: JSON.stringify([
      'api.example.com',
      'kept-agent.example.com',
      'localhost',
    ]),
    TWENTY_INTERNAL_API_URL: internalApiUrl,
  });

const throughProxy = await invokeThroughProxy('run-one');

await invokeThroughProxy('run-two');

const proxyRequestsAfterProxiedRuns = proxyRequests.length;

const withoutProxy = await invoke({
  TWENTY_ALLOWED_OUTBOUND_HOSTS: JSON.stringify(['localhost']),
});

proxy.close();
internalApi.close();

console.log(
  JSON.stringify({
    throughProxy,
    proxyRequests,
    withoutProxy: {
      internalApi: withoutProxy.internalApi,
      proxyRequests: proxyRequests.length - proxyRequestsAfterProxiedRuns,
    },
  }),
);
`;

describe('executor egress proxy routing', () => {
  let executorDirectory: string;

  beforeEach(async () => {
    executorDirectory = await fs.mkdtemp(
      join(tmpdir(), 'executor-egress-proxy-'),
    );

    await fs.cp(EXECUTOR_DIRECTORY_PATH, executorDirectory, {
      recursive: true,
    });
    await fs.writeFile(
      join(executorDirectory, PREBUILT_BUNDLE_FILE_NAME),
      PREBUILT_BUNDLE,
    );
    await fs.writeFile(join(executorDirectory, 'scenario.mjs'), SCENARIO);
  });

  afterEach(async () => {
    await fs.rm(executorDirectory, { recursive: true, force: true });
  });

  it("sends each run through the proxy with that run's token, from agents built in earlier runs too, except the internal API", async () => {
    const { stdout } = await promisify(execFile)(
      process.execPath,
      ['scenario.mjs'],
      { cwd: executorDirectory },
    );

    expect(JSON.parse(stdout)).toEqual({
      throughProxy: {
        externalHost: 'failed',
        keptAgent: 'failed',
        internalApi: 'internal',
      },
      proxyRequests: ['run-one', 'run-two'].flatMap((token) =>
        ['api.example.com:443', 'kept-agent.example.com:443'].map((target) => ({
          target,
          proxyAuthorization: `Basic ${Buffer.from(`twenty:${token}`).toString('base64')}`,
        })),
      ),
      withoutProxy: { internalApi: 'internal', proxyRequests: 0 },
    });
  });
});
