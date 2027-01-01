import { settingsNewRoleTargetsFamilyState } from '@/settings/roles/states/settingsNewRoleTargetsFamilyState';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useMutation } from '@apollo/client/react';
import {
  type ApiKeyForRole,
  AssignRoleToApiKeyDocument,
} from '~/generated-metadata/graphql';

export const useUpdateApiKeyRole = (roleId: string) => {
  const setSettingsNewRoleTargets = useSetAtomFamilyState(
    settingsNewRoleTargetsFamilyState,
    roleId,
  );

  const [assignRoleToApiKeyMutation] = useMutation(AssignRoleToApiKeyDocument);

  const updateApiKeyRoleDraftState = ({
    apiKey,
  }: {
    apiKey: ApiKeyForRole;
  }) => {
    setSettingsNewRoleTargets((newRoleTargets) => ({
      ...newRoleTargets,
      apiKeys: [...newRoleTargets.apiKeys, apiKey],
    }));
  };

  const addApiKeyToRoleAndUpdateState = async ({
    apiKeyId,
  }: {
    apiKeyId: string;
  }) => {
    const { data } = await assignRoleToApiKeyMutation({
      variables: {
        apiKeyId,
        roleId,
      },
      awaitRefetchQueries: true,
      refetchQueries: ['GetRoles'],
    });

    return data?.assignRoleToApiKey;
  };

  const addApiKeysToRole = async ({
    roleId,
    apiKeyIds,
  }: {
    roleId: string;
    apiKeyIds: string[];
  }) => {
    await Promise.all(
      apiKeyIds.map((apiKeyId) =>
        assignRoleToApiKeyMutation({
          variables: {
            roleId,
            apiKeyId,
          },
        }),
      ),
    );
  };

  return {
    addApiKeyToRoleAndUpdateState,
    updateApiKeyRoleDraftState,
    addApiKeysToRole,
  };
};
