import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import * as tar from 'tar';

import {
  MAX_EXTRACTED_SIZE_BYTES,
  extractTarballSecurely,
} from 'src/engine/core-modules/application/application-package/utils/extract-tarball-securely.util';
import { ApplicationExceptionCode } from 'src/engine/core-modules/application/application.exception';

const encodeFileHeader = ({
  path,
  size,
}: {
  path: string;
  size: number;
}): Uint8Array => {
  const block = new Uint8Array(512);

  new tar.Header({
    path,
    size,
    type: 'File',
    mode: 0o644,
    mtime: new Date(0),
  }).encode(block);

  return block;
};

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

  it('rejects an archive whose entries exceed the size limit', async () => {
    const firstFileBody = new Uint8Array(512);

    firstFileBody.set(Buffer.from('ok'));

    // Only the header claims the oversized size, so the archive stays tiny
    await fs.writeFile(
      tarballPath,
      Buffer.concat([
        encodeFileHeader({ path: 'package/first.js', size: 2 }),
        firstFileBody,
        encodeFileHeader({
          path: 'package/huge.bin',
          size: MAX_EXTRACTED_SIZE_BYTES + 1,
        }),
      ]),
    );

    await expect(
      extractTarballSecurely({ tarballPath, targetDir }),
    ).rejects.toMatchObject({
      code: ApplicationExceptionCode.TARBALL_EXTRACTION_FAILED,
    });

    await expect(
      fs.lstat(join(targetDir, 'package', 'huge.bin')),
    ).rejects.toThrow();
  });
});
