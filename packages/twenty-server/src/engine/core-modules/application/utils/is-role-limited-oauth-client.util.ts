import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';

export const isRoleLimitedOAuthClient = (
  application:
    | Pick<FlatApplication, 'sourceType' | 'requestedRoleId'>
    | undefined,
): boolean =>
  isDefined(application) &&
  isOAuthOnlyApplication(application) &&
  isDefined(application.requestedRoleId);
