import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import { join } from 'path';

import { EXECUTOR_FILE_PATH } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/executor-file-path.constant';
import { LAMBDA_EXECUTOR_VERSION } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/constants/lambda-driver.constant';

// Add an entry for each new version, never edit an existing one.
const EXECUTOR_CHECKSUM_BY_VERSION: Record<number, string> = {
  1: '154eb4250b6e15e5f443e8a29c0a8bfae06699805eae8e79ea0e74b59b251d5b',
  2: '42887002bd4467ca5ea3137a3512baad071046bb548b7593a15a543c13c49b13',
  3: '6ea71af62730276f59e7896a35d3a6e32903550536577e57384b73b4aa374fd2',
};

const computeExecutorChecksum = async (): Promise<string> => {
  const hash = createHash('sha256');
  const relativePaths = (
    await fs.readdir(EXECUTOR_FILE_PATH, { recursive: true })
  ).sort();

  for (const relativePath of relativePaths) {
    const filePath = join(EXECUTOR_FILE_PATH, relativePath);

    if (!(await fs.stat(filePath)).isFile()) {
      continue;
    }

    const content = await fs.readFile(filePath);

    hash.update(`${relativePath}\0${content.length}\0`);
    hash.update(content);
  }

  return hash.digest('hex');
};

describe('LAMBDA_EXECUTOR_VERSION', () => {
  it('matches the executor files, so a changed executor needs a version bump', async () => {
    const checksum = await computeExecutorChecksum();

    if (EXECUTOR_CHECKSUM_BY_VERSION[LAMBDA_EXECUTOR_VERSION] !== checksum) {
      throw new Error(
        `The executor files (checksum ${checksum}) do not match the checksum pinned for LAMBDA_EXECUTOR_VERSION ${LAMBDA_EXECUTOR_VERSION}. ` +
          'Bump LAMBDA_EXECUTOR_VERSION in lambda-driver.constant.ts, then add the new version with this checksum to EXECUTOR_CHECKSUM_BY_VERSION in this spec.',
      );
    }
  });
});
