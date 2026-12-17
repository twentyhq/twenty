import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const readDevSeedSampleFile = (filename: string): Promise<Buffer> =>
  readFile(
    join(
      __dirname,
      '../../../../src/engine/workspace-manager/dev-seeder/data/sample-files',
      filename,
    ),
  );
