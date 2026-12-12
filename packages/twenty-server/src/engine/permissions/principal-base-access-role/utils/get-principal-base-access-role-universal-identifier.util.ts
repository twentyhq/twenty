import { v5 } from 'uuid';

import { PRINCIPAL_BASE_ACCESS_ROLE_UNIVERSAL_IDENTIFIER_NAMESPACE } from 'src/engine/permissions/principal-base-access-role/constants/principal-base-access-role.constant';
import { type BaseAccessRolePrincipalIdentity } from 'src/engine/permissions/principal-base-access-role/types/principal-base-access-role.type';
import { getBaseAccessRolePrincipalName } from 'src/engine/permissions/principal-base-access-role/utils/get-base-access-role-principal-name.util';

export const getPrincipalBaseAccessRoleUniversalIdentifier = ({
  principal,
}: {
  principal: BaseAccessRolePrincipalIdentity;
}): string =>
  v5(
    getBaseAccessRolePrincipalName(principal),
    PRINCIPAL_BASE_ACCESS_ROLE_UNIVERSAL_IDENTIFIER_NAMESPACE,
  );
