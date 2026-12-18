import { assertUnreachable } from 'twenty-shared/utils';

import { API_KEYS_BASE_ACCESS_ROLE_PRINCIPAL_NAME } from 'src/engine/permissions/internal/principal-base-access-role/constants/principal-base-access-role.constant';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/internal/principal-base-access-role/types/principal-base-access-role.type';

export const getBaseAccessRolePrincipalName = (
  principal: BaseAccessRolePrincipal,
): string => {
  switch (principal.type) {
    case 'userWorkspace':
      return principal.userWorkspaceId;
    case 'application':
      return `application ${principal.applicationId}`;
    // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
    case 'apiKeys':
      return API_KEYS_BASE_ACCESS_ROLE_PRINCIPAL_NAME;
    default:
      return assertUnreachable(principal);
  }
};
