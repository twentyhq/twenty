import { existsSync } from 'fs';
import { join } from 'path';

import { isDefined } from 'twenty-shared/utils';

import { FRONTEND_PATH } from 'src/engine/core-modules/frontend/constants/frontend-path.constant';

export const isFrontendServedByServer = (
  frontendIndexUrl: string | undefined,
): boolean =>
  isDefined(frontendIndexUrl) || existsSync(join(FRONTEND_PATH, 'index.html'));
