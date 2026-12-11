import fs from 'fs';
import { pipeline } from 'stream/promises';

import { ZipArchive } from 'archiver';

export const createZipFile = async (
  sourceDir: string,
  outPath: string,
): Promise<void> => {
  const output = fs.createWriteStream(outPath);
  const archive = new ZipArchive({
    zlib: { level: 9 },
  });

  const p = pipeline(archive, output);

  archive.directory(sourceDir, false);
  void archive.finalize();

  return p;
};
