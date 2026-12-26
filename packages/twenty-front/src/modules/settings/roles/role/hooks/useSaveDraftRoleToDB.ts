import { useRoleDocumentMetadata } from '@/settings/roles/role/hooks/useRoleDocumentMetadata';
import { getRoleDocument } from '@/settings/roles/role/utils/getRoleDocument';
import { useUpdateAgentRole } from '@/settings/roles/hooks/useUpdateAgentRole';
import { useUpdateApiKeyRole } from '@/settings/roles/hooks/useUpdateApiKeyRole';
import { useUpdateWorkspaceMemberRole } from '@/settings/roles/hooks/useUpdateWorkspaceMemberRole';
import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useApolloClient, useMutation } from '@apollo/client/react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import {
  GetRolesDocument,
  SaveRoleDocument,
} from '~/generated-metadata/graphql';

export const useSaveDraftRoleToDB = ({
  roleId,
  isCreateMode,
  draftRole,
  onSuccess,
}: {
  roleId: string;
  isCreateMode: boolean;
  draftRole: RoleWithPartialMembers;
  onSuccess?: (savedRoleId: string) => void | Promise<void>;
}) => {
  const [saveRole] = useMutation(SaveRoleDocument);
  const { addWorkspaceMembersToRole } = useUpdateWorkspaceMemberRole(roleId);
  const { addAgentsToRole } = useUpdateAgentRole(roleId);
  const { addApiKeysToRole } = useUpdateApiKeyRole(roleId);
  const roleDocumentMetadata = useRoleDocumentMetadata();

  const setSettingsPersistedRole = useSetAtomFamilyState(
    settingsPersistedRoleFamilyState,
    roleId,
  );

  const apolloClient = useApolloClient();

  const refreshPersistedRole = async (savedRoleId: string) => {
    const { data } = await apolloClient.query({
      query: GetRolesDocument,
      fetchPolicy: 'network-only',
    });
    const fetchedRole = data?.getRoles.find((role) => role.id === savedRoleId);

    if (!isDefined(fetchedRole)) {
      throw new Error(doNotTranslate('Saved role not found'));
    }

    setSettingsPersistedRole(fetchedRole);

    return fetchedRole;
  };

  // Assignments are not part of the role: a new role gets the ones picked while creating it
  const assignEntitiesToRole = async (savedRoleId: string) => {
    if (
      draftRole.canBeAssignedToUsers &&
      isNonEmptyArray(draftRole.workspaceMembers)
    ) {
      await addWorkspaceMembersToRole({
        roleId: savedRoleId,
        workspaceMemberIds: draftRole.workspaceMembers.map(({ id }) => id),
      });
    }

    if (draftRole.canBeAssignedToAgents && isNonEmptyArray(draftRole.agents)) {
      await addAgentsToRole({
        roleId: savedRoleId,
        agentIds: draftRole.agents.map(({ id }) => id),
      });
    }

    if (
      draftRole.canBeAssignedToApiKeys &&
      isNonEmptyArray(draftRole.apiKeys)
    ) {
      await addApiKeysToRole({
        roleId: savedRoleId,
        apiKeyIds: draftRole.apiKeys.map(({ id }) => id),
      });
    }
  };

  const saveDraftRoleToDB = async () => {
    const { data } = await saveRole({
      variables: {
        role: getRoleDocument({
          role: isCreateMode ? { ...draftRole, id: roleId } : draftRole,
          metadata: roleDocumentMetadata,
        }),
      },
    });

    if (!isDefined(data)) {
      return;
    }

    const savedRoleId = data.saveRole.id;

    if (isCreateMode) {
      await assignEntitiesToRole(savedRoleId);
    }

    if (isDefined(onSuccess)) {
      await onSuccess(savedRoleId);
    }

    return refreshPersistedRole(savedRoleId);
  };

  return {
    saveDraftRoleToDB,
  };
};
