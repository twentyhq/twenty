import { join } from 'path';

import { EXECUTOR_FILE_PATH } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/executor-file-path.constant';

export const ERROR_CAUSES_FILE_PATH = join(
  EXECUTOR_FILE_PATH,
  'error-causes.mjs',
);
