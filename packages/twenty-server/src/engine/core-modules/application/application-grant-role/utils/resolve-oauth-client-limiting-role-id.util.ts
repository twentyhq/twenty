import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { type RoleIdsByTarget } from 'src/engine/metadata-modules/role-target/types/role-ids-by-target.type';

// An OAuth client acts with its member's rights, so the role an admin gives it only takes rights away
export const resolveOAuthClientLimitingRoleId = ({
  flatApplication,
  roleIdsByTarget,
}: {
  flatApplication: Pick<FlatApplication, 'id' | 'sourceType'>;
  roleIdsByTarget: Pick<RoleIdsByTarget, 'targetApplicationId'>;
}): string | undefined =>
  isOAuthOnlyApplication(flatApplication)
    ? roleIdsByTarget.targetApplicationId[flatApplication.id]?.[0]
    : undefined;
