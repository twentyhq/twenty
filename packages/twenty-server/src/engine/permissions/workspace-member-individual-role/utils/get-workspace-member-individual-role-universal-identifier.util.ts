import { v5 } from 'uuid';

import {
  API_KEYS_INDIVIDUAL_ROLE_PRINCIPAL_NAME,
  WORKSPACE_MEMBER_INDIVIDUAL_ROLE_UNIVERSAL_IDENTIFIER_NAMESPACE,
} from 'src/engine/permissions/workspace-member-individual-role/constants/workspace-member-individual-role.constant';
import { type WorkspaceMemberIndividualRolePrincipal } from 'src/engine/permissions/workspace-member-individual-role/types/workspace-member-individual-role.type';

export const getWorkspaceMemberIndividualRoleUniversalIdentifier = ({
  principal,
}: {
  principal: WorkspaceMemberIndividualRolePrincipal;
}): string =>
  v5(
    // TODO(@charlesBochet): remove the API key channel visibility exemption after 2026-11-30
    principal.type === 'apiKeys'
      ? API_KEYS_INDIVIDUAL_ROLE_PRINCIPAL_NAME
      : principal.userWorkspaceId,
    WORKSPACE_MEMBER_INDIVIDUAL_ROLE_UNIVERSAL_IDENTIFIER_NAMESPACE,
  );
