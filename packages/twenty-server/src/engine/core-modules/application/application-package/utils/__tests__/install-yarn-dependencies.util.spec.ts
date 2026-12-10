import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

import { installYarnDependencies } from 'src/engine/core-modules/application/application-package/constants/yarn-engine/install-yarn-dependencies.cjs';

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

  it('passes only allowlisted server environment variables to Yarn', async () => {
    const destination = join(directory, 'install');
    jest.replaceProperty(process, 'env', {
      PATH: '/usr/bin:/bin',
      YARN_HTTPS_PROXY: 'http://proxy.internal:3128',
      APP_SECRET: 'app-secret',
      PG_DATABASE_URL: 'postgres://twenty:secret@database/twenty',
      AWS_SECRET_ACCESS_KEY: 'aws-secret',
      YARN_NPM_AUTH_TOKEN: 'registry-token',
      NODE_OPTIONS: '--require=/missing-parent-loader.cjs',
    });
    await writeFile(
      join(yarnEngineDirectory, '.yarn/releases/yarn-4.9.2.cjs'),
      `require('fs').writeFileSync('environment.json', JSON.stringify(process.env));`,
    );

    await installYarnDependencies({
      directory: destination,
      yarnEngineDirectory,
      args: ['install'],
      env: { YARN_ENABLE_SCRIPTS: 'false' },
      timeout: 5000,
    });

    const environment = JSON.parse(
      await readFile(join(destination, 'environment.json'), 'utf8'),
    );
    expect(environment).toMatchObject({
      PATH: '/usr/bin:/bin',
      YARN_HTTPS_PROXY: 'http://proxy.internal:3128',
      HOME: destination,
      YARN_CACHE_FOLDER: join(destination, '.yarn-cache'),
      YARN_ENABLE_GLOBAL_CACHE: 'false',
      YARN_ENABLE_SCRIPTS: 'false',
    });
    expect(environment).not.toHaveProperty('APP_SECRET');
    expect(environment).not.toHaveProperty('PG_DATABASE_URL');
    expect(environment).not.toHaveProperty('AWS_SECRET_ACCESS_KEY');
    expect(environment).not.toHaveProperty('YARN_NPM_AUTH_TOKEN');
    expect(environment).not.toHaveProperty('NODE_OPTIONS');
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
