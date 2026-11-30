import { join, resolve } from 'path';

import { ASSET_PATH } from 'src/constants/assets-path';

export const EXECUTOR_FILE_PATH = resolve(
  __dirname,
  join(
    ASSET_PATH,
    `engine/core-modules/logic-function/logic-function-drivers/constants/executor`,
  ),
);

export const OUTBOUND_HOST_GUARD_FILE_PATH = join(
  EXECUTOR_FILE_PATH,
  'outbound-host-guard.mjs',
);
