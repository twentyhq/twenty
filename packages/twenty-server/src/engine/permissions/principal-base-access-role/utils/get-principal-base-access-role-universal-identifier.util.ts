import { v5 } from 'uuid';

import {
  API_KEYS_BASE_ACCESS_ROLE_PRINCIPAL_NAME,
  PRINCIPAL_BASE_ACCESS_ROLE_UNIVERSAL_IDENTIFIER_NAMESPACE,
} from 'src/engine/permissions/principal-base-access-role/constants/principal-base-access-role.constant';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/principal-base-access-role/types/principal-base-access-role.type';

export const getPrincipalBaseAccessRoleUniversalIdentifier = ({
  principal,
}: {
  principal: BaseAccessRolePrincipal;
}): string =>
  v5(
    // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
    principal.type === 'apiKeys'
      ? API_KEYS_BASE_ACCESS_ROLE_PRINCIPAL_NAME
      : principal.userWorkspaceId,
    PRINCIPAL_BASE_ACCESS_ROLE_UNIVERSAL_IDENTIFIER_NAMESPACE,
  );
