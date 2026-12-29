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
  if (flatApplication.id === workspaceCustomApplicationId) {
    return flatApplication.requestedRoleId ?? undefined;
  }

  // An application that ships code gets nothing it does not request, while an OAuth client has nothing to request with
  if (
    !isDefined(flatApplication.requestedRoleId) &&
    !isOAuthOnlyApplication(flatApplication)
  ) {
    return undefined;
  }

  return roleIdsByTarget.targetApplicationId[flatApplication.id]?.[0];
};
