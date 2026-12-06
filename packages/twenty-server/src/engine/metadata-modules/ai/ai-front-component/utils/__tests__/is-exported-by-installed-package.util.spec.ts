import { mkdir, mkdtemp, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

import { isExportedByInstalledPackage } from 'src/engine/metadata-modules/ai/ai-front-component/utils/is-exported-by-installed-package.util';

describe('isExportedByInstalledPackage', () => {
  let directory: string;

  const installPackage = async (packageName: string, packageJson: object) => {
    const packageDirectory = join(directory, 'node_modules', packageName);

    await mkdir(packageDirectory, { recursive: true });
    await writeFile(
      join(packageDirectory, 'package.json'),
      JSON.stringify(packageJson),
    );
  };

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'installed-package-test-'));
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  it('checks subpaths against the exports map', async () => {
    await installPackage('twenty-ui', {
      exports: { './theme': './dist/theme.js', './style.css': './style.css' },
    });

    await expect(
      isExportedByInstalledPackage({ directory, specifier: 'twenty-ui/theme' }),
    ).resolves.toBe(true);
    await expect(
      isExportedByInstalledPackage({
        directory,
        specifier: 'twenty-ui/style.css',
      }),
    ).resolves.toBe(true);
    await expect(
      isExportedByInstalledPackage({
        directory,
        specifier: 'twenty-ui/components/charts',
      }),
    ).resolves.toBe(false);
  });

  it('checks scoped packages and their root entry', async () => {
    await installPackage('@scope/ui', { exports: { '.': './index.js' } });

    await expect(
      isExportedByInstalledPackage({ directory, specifier: '@scope/ui' }),
    ).resolves.toBe(true);
    await expect(
      isExportedByInstalledPackage({ directory, specifier: '@scope/ui/theme' }),
    ).resolves.toBe(false);
  });

  it.each([
    ['has no exports map', { main: './index.js' }],
    ['exports one root entry', { exports: './index.js' }],
    ['exports subpath patterns', { exports: { './*': './dist/*.js' } }],
  ])(
    'leaves the specifier to the build when the package %s',
    async (_label, packageJson) => {
      await installPackage('twenty-ui', packageJson);

      await expect(
        isExportedByInstalledPackage({
          directory,
          specifier: 'twenty-ui/components/charts',
        }),
      ).resolves.toBe(true);
    },
  );

  it('leaves a package that is not installed to the build', async () => {
    await expect(
      isExportedByInstalledPackage({ directory, specifier: 'twenty-ui/theme' }),
    ).resolves.toBe(true);
  });
});
