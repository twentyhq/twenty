import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import * as tar from 'tar';

import { extractTarballSecurely } from 'src/engine/core-modules/application/application-package/utils/extract-tarball-securely.util';

describe('extractTarballSecurely', () => {
  let workDir: string;
  let sourceDir: string;
  let targetDir: string;
  let tarballPath: string;

  beforeEach(async () => {
    workDir = await fs.mkdtemp(join(tmpdir(), 'extract-tarball-securely-'));
    sourceDir = join(workDir, 'source');
    targetDir = join(workDir, 'target');
    tarballPath = join(workDir, 'package.tgz');

    await fs.mkdir(join(sourceDir, 'package'), { recursive: true });
    await fs.mkdir(targetDir);
    await fs.writeFile(join(sourceDir, 'package', 'index.js'), 'ok');
    await fs.symlink('/etc/passwd', join(sourceDir, 'package', 'passwd'));

    await tar.create({ file: tarballPath, cwd: sourceDir, gzip: true }, [
      'package',
    ]);
  });

  afterEach(async () => {
    await fs.rm(workDir, { recursive: true, force: true });
  });

  it('extracts regular files into the target directory', async () => {
    await extractTarballSecurely({ tarballPath, targetDir });

    await expect(
      fs.readFile(join(targetDir, 'package', 'index.js'), 'utf8'),
    ).resolves.toBe('ok');
  });

  it('skips symbolic links', async () => {
    await extractTarballSecurely({ tarballPath, targetDir });

    await expect(
      fs.lstat(join(targetDir, 'package', 'passwd')),
    ).rejects.toThrow();
  });
});
