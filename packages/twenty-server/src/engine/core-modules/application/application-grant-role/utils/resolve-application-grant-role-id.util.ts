import { isDefined } from 'twenty-shared/utils';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';

export const resolveApplicationGrantRoleId = ({
  flatApplication,
  workspaceCustomApplicationId,
  flatRoleTargetByApplicationIdMaps,
}: {
  flatApplication: Pick<
    FlatApplication,
    'id' | 'requestedRoleId' | 'sourceType'
  >;
  workspaceCustomApplicationId: string;
  flatRoleTargetByApplicationIdMaps: Partial<
    Record<string, Pick<FlatRoleTarget, 'roleId'>>
  >;
}): string | undefined => {
  if (
    isOAuthOnlyApplication(flatApplication) ||
    !isDefined(flatApplication.requestedRoleId)
  ) {
    return undefined;
  }

  if (flatApplication.id === workspaceCustomApplicationId) {
    return flatApplication.requestedRoleId;
  }

  return flatRoleTargetByApplicationIdMaps[flatApplication.id]?.roleId;
};
