import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const EGRESS_RELAY_MODULE_URL = pathToFileURL(
  join(__dirname, '..', 'executor', 'egress-relay.mjs'),
).href;

// argv[1] lists the proxy's answer to each CONNECT, or is null to connect without a proxy.
const SCENARIO = `
import net from 'node:net';
import { startEgressRelay } from '${EGRESS_RELAY_MODULE_URL}';

const proxyStatusCodes = JSON.parse(process.argv[1]);
let connectRequestCount = 0;

const server = net.createServer((socket) => {
  socket.on('error', () => undefined);
  socket.on('data', (data) => {
    if (!data.toString('latin1').startsWith('CONNECT ')) {
      socket.write('pong');

      return;
    }

    const statusCode = proxyStatusCodes[connectRequestCount];

    connectRequestCount += 1;

    if (statusCode === 200) {
      socket.write('HTTP/1.1 200 Connection Established\\r\\n\\r\\n');
    } else {
      socket.end(\`HTTP/1.1 \${statusCode} Refused\\r\\nConnection: close\\r\\n\\r\\n\`);
    }
  });
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

const authority = \`127.0.0.1:\${server.address().port}\`;
const relay = await startEgressRelay();

if (proxyStatusCodes !== null) {
  relay.setUpstreamProxy(\`http://twenty:token@\${authority}\`);
}

const client = net.connect(Number(new URL(relay.url).port), '127.0.0.1');
let received = '';

client.write(\`CONNECT \${authority} HTTP/1.1\\r\\nHost: \${authority}\\r\\n\\r\\n\`);

await new Promise((resolve) => {
  client.on('data', (chunk) => {
    received += chunk.toString('latin1');

    if (received.endsWith('pong')) {
      resolve();
    } else if (received.startsWith('HTTP/1.1 200 ') && received.endsWith('\\r\\n\\r\\n')) {
      client.write('ping');
    }
  });
  client.on('close', resolve);
});

console.log(
  JSON.stringify({
    connectRequestCount,
    statusLine: received.split('\\r\\n', 1)[0],
    isTunnelOpen: received.endsWith('pong'),
  }),
);
process.exit(0);
`;

const connectThroughRelay = async (proxyStatusCodes: number[] | null) => {
  const { stdout } = await promisify(execFile)(process.execPath, [
    '--input-type=module',
    '--eval',
    SCENARIO,
    JSON.stringify(proxyStatusCodes),
  ]);

  return JSON.parse(stdout);
};

describe('egress relay CONNECT', () => {
  it('opens a tunnel to the target without a proxy', async () => {
    expect(await connectThroughRelay(null)).toEqual({
      connectRequestCount: 0,
      statusLine: 'HTTP/1.1 200 Connection Established',
      isTunnelOpen: true,
    });
  });

  it('opens a tunnel through the proxy', async () => {
    expect(await connectThroughRelay([200])).toEqual({
      connectRequestCount: 1,
      statusLine: 'HTTP/1.1 200 Connection Established',
      isTunnelOpen: true,
    });
  });

  it('retries once on a new connection when a full proxy refuses with 503', async () => {
    expect(await connectThroughRelay([503, 200])).toEqual({
      connectRequestCount: 2,
      statusLine: 'HTTP/1.1 200 Connection Established',
      isTunnelOpen: true,
    });
  });

  it('passes a second 503 to the client', async () => {
    expect(await connectThroughRelay([503, 503, 200])).toEqual({
      connectRequestCount: 2,
      statusLine: 'HTTP/1.1 503 Refused',
      isTunnelOpen: false,
    });
  });

  it('does not retry any other refusal', async () => {
    expect(await connectThroughRelay([403, 200])).toEqual({
      connectRequestCount: 1,
      statusLine: 'HTTP/1.1 403 Refused',
      isTunnelOpen: false,
    });
  });
});
