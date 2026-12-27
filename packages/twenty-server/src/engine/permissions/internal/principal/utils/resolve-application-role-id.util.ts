import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';
import { resolveApplicationGrantRoleId } from 'src/engine/core-modules/application/application-grant-role/utils/resolve-application-grant-role-id.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';

export const resolveApplicationRoleId = ({
  application,
  workspaceCustomApplicationId,
  roleIdsByTarget,
}: {
  application: Pick<FlatApplication, 'id' | 'requestedRoleId' | 'sourceType'>;
  workspaceCustomApplicationId: string;
  roleIdsByTarget: Pick<RoleIdsByTarget, 'targetApplicationId'>;
}): string | undefined => {
  if (isOAuthOnlyApplication(application)) {
    return application.requestedRoleId ?? undefined;
  }

  return resolveApplicationGrantRoleId({
    flatApplication: application,
    workspaceCustomApplicationId,
    roleIdsByTarget,
  });
};
