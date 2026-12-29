import { isNonEmptyString } from '@sniptt/guards';

import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { TWENTY_CURRENT_VERSION } from 'src/engine/core-modules/upgrade/constants/twenty-current-version.constant';

export const getWorkspaceCacheVersion = (
  twentyConfigService: TwentyConfigService,
): string => {
  const appVersion = twentyConfigService.get('APP_VERSION');

  return isNonEmptyString(appVersion) ? appVersion : TWENTY_CURRENT_VERSION;
};
