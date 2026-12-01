import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import { join } from 'path';

import { LAMBDA_EXECUTOR_VERSION } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';

// Add an entry for each new version, never edit an existing one.
const EXECUTOR_CHECKSUM_BY_VERSION: Record<number, string> = {
  1: '154eb4250b6e15e5f443e8a29c0a8bfae06699805eae8e79ea0e74b59b251d5b',
};

const EXECUTOR_DIRECTORY = join(__dirname, '..', 'executor');

const computeExecutorChecksum = async (): Promise<string> => {
  const hash = createHash('sha256');
  const fileNames = (await fs.readdir(EXECUTOR_DIRECTORY)).sort();

  for (const fileName of fileNames) {
    const content = await fs.readFile(join(EXECUTOR_DIRECTORY, fileName));

    hash.update(`${fileName}\0${content.length}\0`);
    hash.update(content);
  }

  return hash.digest('hex');
};

describe('LAMBDA_EXECUTOR_VERSION', () => {
  it('matches the executor files, so a changed executor needs a version bump', async () => {
    expect(EXECUTOR_CHECKSUM_BY_VERSION[LAMBDA_EXECUTOR_VERSION]).toBe(
      await computeExecutorChecksum(),
    );
  });
});
