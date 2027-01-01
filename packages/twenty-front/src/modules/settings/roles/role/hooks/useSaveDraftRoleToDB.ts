import { useAssignRole } from '@/settings/roles/hooks/useAssignRole';
import { getRoleManifestToSave } from '@/settings/roles/role/utils/getRoleManifestToSave';
import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { type RoleTargets } from '@/settings/roles/types/RoleWithPartialMembers';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useApolloClient, useMutation } from '@apollo/client/react';
import { type RoleManifest } from 'twenty-shared/application';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import {
  GetRolesDocument,
  SaveRoleDocument,
} from '~/generated-metadata/graphql';

export const useSaveDraftRoleToDB = ({
  roleId,
  isCreateMode,
  draftRole,
  newRoleTargets,
  onSuccess,
}: {
  roleId: string;
  isCreateMode: boolean;
  draftRole: RoleManifest;
  newRoleTargets: Partial<RoleTargets>;
  onSuccess?: (savedRoleId: string) => void | Promise<void>;
}) => {
  const [saveRole] = useMutation(SaveRoleDocument);
  const { assignRole } = useAssignRole();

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

  const assignEntitiesToRole = async (savedRoleId: string) => {
    const { workspaceMembers = [], agents = [], apiKeys = [] } = newRoleTargets;

    const assignTargets = (
      targetType: 'member' | 'agent' | 'apiKey',
      targets: { id: string }[],
    ) =>
      Promise.all(
        targets.map(({ id }) =>
          assignRole({ roleId: savedRoleId, targetType, targetId: id }),
        ),
      );

    if (draftRole.canBeAssignedToUsers) {
      await assignTargets('member', workspaceMembers);
    }

    if (draftRole.canBeAssignedToAgents) {
      await assignTargets('agent', agents);
    }

    if (draftRole.canBeAssignedToApiKeys) {
      await assignTargets('apiKey', apiKeys);
    }
  };

  const saveDraftRoleToDB = async (roleToSave: RoleManifest = draftRole) => {
    const { data } = await saveRole({
      variables: {
        role: getRoleManifestToSave(roleToSave),
      },
    });

    if (!isDefined(data)) {
      throw new Error(doNotTranslate('Role was not saved'));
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
