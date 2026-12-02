import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

import { PREBUILT_BUNDLE_FILE_NAME } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';

// This spec lives outside executor/ because that folder is copied whole into the Lambda zip.
const EXECUTOR_DIRECTORY_PATH = join(__dirname, '..', 'executor');

const PREBUILT_BUNDLE = `
const describeFetch = (url) =>
  fetch(url).then(
    (response) => response.text(),
    () => 'failed',
  );

export const main = async ({ internalApiUrl }) => ({
  externalHost: await describeFetch('https://api.example.com/'),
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

const throughProxy = await invoke({
  TWENTY_EGRESS_PROXY_URL:
    'http://twenty:run-token@127.0.0.1:' + proxy.address().port,
  TWENTY_ALLOWED_OUTBOUND_HOSTS: JSON.stringify(['api.example.com', 'localhost']),
  TWENTY_INTERNAL_API_URL: internalApiUrl,
});
const proxyRequestsAfterProxiedRun = proxyRequests.length;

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
      proxyRequests: proxyRequests.length - proxyRequestsAfterProxiedRun,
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

  it('sends a run through the proxy with its token, except the internal API, and only that run', async () => {
    const { stdout } = await promisify(execFile)(
      process.execPath,
      ['scenario.mjs'],
      { cwd: executorDirectory },
    );

    expect(JSON.parse(stdout)).toEqual({
      throughProxy: {
        externalHost: 'failed',
        internalApi: 'internal',
      },
      proxyRequests: [
        {
          target: 'api.example.com:443',
          proxyAuthorization: `Basic ${Buffer.from('twenty:run-token').toString('base64')}`,
        },
      ],
      withoutProxy: { internalApi: 'internal', proxyRequests: 0 },
    });
  });
});
