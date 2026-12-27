import { isDefined } from 'twenty-shared/utils';

import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';

export const resolveApplicationGrantRoleId = ({
  flatApplication,
  workspaceCustomApplicationId,
  roleIdsByTarget,
}: {
  flatApplication: Pick<
    FlatApplication,
    'id' | 'requestedRoleId' | 'sourceType'
  >;
  workspaceCustomApplicationId: string;
  roleIdsByTarget: Pick<RoleIdsByTarget, 'targetApplicationId'>;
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

  return roleIdsByTarget.targetApplicationId[flatApplication.id]?.[0];
};
