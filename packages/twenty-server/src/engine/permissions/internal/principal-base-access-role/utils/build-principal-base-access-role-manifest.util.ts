import { type RoleManifest } from 'twenty-shared/application';

import { PRINCIPAL_BASE_ACCESS_ROLE_LABEL_PREFIX } from 'src/engine/permissions/internal/principal-base-access-role/constants/principal-base-access-role.constant';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/internal/principal-base-access-role/types/principal-base-access-role.type';
import { getBaseAccessRolePrincipalName } from 'src/engine/permissions/internal/principal-base-access-role/utils/get-base-access-role-principal-name.util';
import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';

const BASE_ACCESS_ROLE_DESCRIPTIONS: Record<
  BaseAccessRolePrincipal['type'],
  string
> = {
  userWorkspace: 'Permissions of one workspace member',
  application: 'Permissions of one application',
  apiKeys: 'Permissions of API keys',
};

export const buildPrincipalBaseAccessRoleManifest = ({
  principal,
  recordsPermissions,
}: {
  principal: BaseAccessRolePrincipal;
  recordsPermissions: RoleManifest['recordsPermissions'];
}): RoleManifest => ({
  universalIdentifier: getPrincipalBaseAccessRoleUniversalIdentifier({
    principal,
  }),
  label: `${PRINCIPAL_BASE_ACCESS_ROLE_LABEL_PREFIX}${getBaseAccessRolePrincipalName(principal)}`,
  description: BASE_ACCESS_ROLE_DESCRIPTIONS[principal.type],
  icon: 'IconLock',
  canBeAssignedToUsers: false,
  canBeAssignedToAgents: false,
  canBeAssignedToApiKeys: false,
  recordsPermissions,
});
