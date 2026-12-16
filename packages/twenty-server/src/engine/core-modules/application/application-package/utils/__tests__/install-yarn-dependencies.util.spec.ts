import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'fs/promises';
import { type AddressInfo, createServer } from 'net';
import { tmpdir } from 'os';
import { join } from 'path';

import {
  getYarnInstallEnvironment,
  installYarnDependencies,
} from 'src/engine/core-modules/application/application-package/constants/yarn-engine/install-yarn-dependencies.cjs';

jest.useRealTimers();

describe('installYarnDependencies', () => {
  let directory: string;
  let yarnEngineDirectory: string;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'yarn-install-test-'));
    yarnEngineDirectory = join(directory, 'engine');
    await mkdir(join(yarnEngineDirectory, '.yarn/releases'), {
      recursive: true,
    });
    await writeFile(
      join(yarnEngineDirectory, '.yarn/releases/yarn-4.9.2.cjs'),
      `
const { writeFileSync } = require('fs');
writeFileSync('install-result.json', JSON.stringify({
  args: process.argv.slice(2),
  cwd: process.cwd(),
  nodeOptions: process.env.NODE_OPTIONS,
  scripts: process.env.YARN_ENABLE_SCRIPTS,
}));
`,
    );
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await rm(directory, { recursive: true, force: true });
  });

  it.each([
    ['install', '--immutable'],
    ['workspaces', 'focus', '--all', '--production'],
  ])('runs the copied engine with caller arguments %j', async (...args) => {
    const destination = join(directory, 'install');
    jest.replaceProperty(process, 'env', {
      ...process.env,
      NODE_OPTIONS: '--require=/missing-parent-loader.cjs',
    });

    await installYarnDependencies({
      directory: destination,
      yarnEngineDirectory,
      args,
      env: { YARN_ENABLE_SCRIPTS: 'false' },
      timeout: 5000,
    });

    const result = JSON.parse(
      await readFile(join(destination, 'install-result.json'), 'utf8'),
    );
    expect(result).toEqual({
      args,
      cwd: await realpath(destination),
      scripts: 'false',
    });
  });

  it('preserves installer stderr on failure', async () => {
    await writeFile(
      join(yarnEngineDirectory, '.yarn/releases/yarn-4.9.2.cjs'),
      `process.stderr.write('dependency resolution failed'); process.exit(1);`,
    );

    await expect(
      installYarnDependencies({
        directory: join(directory, 'install'),
        yarnEngineDirectory,
        args: ['install', '--immutable'],
        timeout: 5000,
      }),
    ).rejects.toMatchObject({
      stderr: 'dependency resolution failed',
      code: 1,
    });
  });
});

describe('installYarnDependencies with a proxy', () => {
  it('opens registry tunnels through the proxy with the credentials of its URL', async () => {
    const connectRequests: { requestLine: string; authorization?: string }[] =
      [];
    const proxy = createServer((socket) => {
      socket.on('error', () => undefined);
      socket.once('data', (data) => {
        const [requestLine, ...headerLines] = data
          .toString('latin1')
          .split('\r\n\r\n')[0]
          .split('\r\n');

        connectRequests.push({
          requestLine,
          authorization: headerLines
            .find((line) => /^proxy-authorization:/i.test(line))
            ?.replace(/^proxy-authorization:\s*/i, ''),
        });
        socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      });
    });
    const directory = await mkdtemp(join(tmpdir(), 'yarn-proxy-test-'));

    await new Promise<void>((resolve) => proxy.listen(0, '127.0.0.1', resolve));

    try {
      await writeFile(
        join(directory, 'package.json'),
        JSON.stringify({
          name: 'probe',
          dependencies: { 'is-number': '7.0.0' },
        }),
      );
      await writeFile(join(directory, 'yarn.lock'), '');

      await expect(
        installYarnDependencies({
          directory,
          yarnEngineDirectory: join(__dirname, '../../constants/yarn-engine'),
          args: ['install', '--mode=skip-build'],
          env: { YARN_ENABLE_SCRIPTS: 'false', YARN_ENABLE_TELEMETRY: '0' },
          proxyUrl: `http://twenty:${encodeURIComponent('token+value')}@127.0.0.1:${(proxy.address() as AddressInfo).port}`,
          timeout: 60_000,
        }),
      ).rejects.toBeDefined();
    } finally {
      proxy.close();
      await rm(directory, { recursive: true, force: true });
    }

    expect(connectRequests[0]).toEqual({
      requestLine: 'CONNECT registry.yarnpkg.com:443 HTTP/1.1',
      authorization: `Basic ${Buffer.from('twenty:token+value').toString('base64')}`,
    });
  });
});

describe('getYarnInstallEnvironment', () => {
  it('keeps only allowlisted host variables and scopes Yarn to the install directory', () => {
    expect(
      getYarnInstallEnvironment({
        directory: '/install',
        env: { YARN_ENABLE_SCRIPTS: 'false' },
        hostEnvironment: {
          PATH: '/usr/bin:/bin',
          YARN_HTTPS_PROXY: 'http://proxy.internal:3128',
          APP_SECRET: 'app-secret',
          PG_DATABASE_URL: 'postgres://twenty:secret@database/twenty',
          AWS_SECRET_ACCESS_KEY: 'aws-secret',
          YARN_NPM_AUTH_TOKEN: 'registry-token',
          NODE_OPTIONS: '--require=/missing-parent-loader.cjs',
        },
      }),
    ).toEqual({
      PATH: '/usr/bin:/bin',
      YARN_HTTPS_PROXY: 'http://proxy.internal:3128',
      HOME: '/install',
      YARN_CACHE_FOLDER: join('/install', '.yarn-cache'),
      YARN_ENABLE_GLOBAL_CACHE: 'false',
      YARN_ENABLE_SCRIPTS: 'false',
    });
  });
});
