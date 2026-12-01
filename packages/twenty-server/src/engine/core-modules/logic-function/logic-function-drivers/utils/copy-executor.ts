import { promises as fs } from 'fs';

import { EXECUTOR_FILE_PATH } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/executor-file-path.constant';

export const copyExecutor = async (buildDirectory: string) => {
  await fs.mkdir(buildDirectory, {
    recursive: true,
  });
  await fs.cp(EXECUTOR_FILE_PATH, buildDirectory, {
    recursive: true,
  });
};
