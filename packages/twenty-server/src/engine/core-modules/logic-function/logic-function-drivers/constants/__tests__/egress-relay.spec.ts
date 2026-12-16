import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const EGRESS_RELAY_MODULE_URL = pathToFileURL(
  join(__dirname, '..', 'executor', 'egress-relay.mjs'),
).href;

const SCENARIO = `
import net from 'node:net';
import { startEgressRelay } from '${EGRESS_RELAY_MODULE_URL}';

const scenario = process.argv[1];

const proxy = net.createServer((socket) => {
  socket.on('error', () => undefined);

  if (scenario === 'forged-status-line') {
    socket.once('data', () =>
      socket.end('HTTP/1.1 403 Forbidden' + 'x'.repeat(5_000) + '\\nFORGED LINE\\r\\n\\r\\n'),
    );
  }
});

await new Promise((resolve) => proxy.listen(0, '127.0.0.1', resolve));

const proxyPort = proxy.address().port;

if (scenario === 'unreachable-proxy') {
  await new Promise((resolve) => proxy.close(resolve));
}

const relay = await startEgressRelay();

relay.setUpstreamProxy('http://twenty:token@127.0.0.1:' + proxyPort);

const client = net.connect(Number(new URL(relay.url).port), '127.0.0.1');

client.on('error', () => undefined);
client.write(
  scenario === 'aborted-request'
    ? 'GET http://example.com/ HTTP/1.1\\r\\nHost: example.com\\r\\n\\r\\n'
    : 'CONNECT example.com:443 HTTP/1.1\\r\\nHost: example.com:443\\r\\n\\r\\n',
);

await new Promise((resolve) => setTimeout(resolve, 200));
client.destroy();
await new Promise((resolve) => setTimeout(resolve, 200));
process.exit(0);
`;

const readRelayLogLines = async (scenario: string) => {
  const { stderr } = await promisify(execFile)(process.execPath, [
    '--input-type=module',
    '--eval',
    SCENARIO,
    scenario,
  ]);

  return stderr.split('\n').filter((line) => line !== '');
};

describe('egress relay logs', () => {
  it('names only the error code when the egress proxy is unreachable', async () => {
    expect(await readRelayLogLines('unreachable-proxy')).toEqual([
      'Egress relay could not reach the egress proxy for example.com:443: ECONNREFUSED',
    ]);
  });

  it('keeps a proxy status line to one capped line', async () => {
    const [logLine, ...otherLogLines] =
      await readRelayLogLines('forged-status-line');

    expect(otherLogLines).toEqual([]);
    expect(logLine).toMatch(
      /^Egress relay could not reach example\.com:443: the egress proxy answered 403 Forbiddenx+$/,
    );
    expect(logLine.length).toBeLessThan(300);
  });

  it('logs nothing for a request the app aborted', async () => {
    expect(await readRelayLogLines('aborted-request')).toEqual([]);
  });
});
