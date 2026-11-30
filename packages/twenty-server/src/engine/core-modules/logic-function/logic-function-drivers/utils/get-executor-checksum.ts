import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import { join } from 'path';

import { EXECUTOR_FILE_PATH } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/executor-file-path.constant';

let executorChecksumPromise: Promise<string> | undefined;

const computeExecutorChecksum = async (): Promise<string> => {
  const hash = createHash('sha256');
  const fileNames = (await fs.readdir(EXECUTOR_FILE_PATH)).sort();

  for (const fileName of fileNames) {
    const content = await fs.readFile(join(EXECUTOR_FILE_PATH, fileName));

    hash.update(`${fileName}\0${content.length}\0`);
    hash.update(content);
  }

  return hash.digest('hex');
};

export const getExecutorChecksum = (): Promise<string> => {
  executorChecksumPromise ??= computeExecutorChecksum();

  return executorChecksumPromise;
};
