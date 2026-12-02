import { existsSync } from 'fs';
import { join } from 'path';

import { isDefined } from 'twenty-shared/utils';

import { FRONTEND_PATH } from 'src/engine/core-modules/frontend/constants/frontend-path.constant';

// The bundled frontend can't appear or disappear while the process runs.
let isFrontendBundled: boolean | undefined;

export const isFrontendServedByServer = (
  frontendIndexUrl: string | undefined,
): boolean => {
  isFrontendBundled ??= existsSync(join(FRONTEND_PATH, 'index.html'));

  return isDefined(frontendIndexUrl) || isFrontendBundled;
};
