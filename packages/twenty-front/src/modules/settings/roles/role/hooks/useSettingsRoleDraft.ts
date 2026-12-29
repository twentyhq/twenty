import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { useSaveDraftRoleToDB } from '@/settings/roles/role/hooks/useSaveDraftRoleToDB';
import { isDraftRoleDirty } from '@/settings/roles/role/utils/isDraftRoleDirty';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { settingsInitialDraftRoleFamilyState } from '@/settings/roles/states/settingsInitialDraftRoleFamilyState';
import { settingsPersistedRoleFamilyState } from '@/settings/roles/states/settingsPersistedRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

type UseSettingsRoleDraftArgs = Omit<
  Parameters<typeof useSaveDraftRoleToDB>[0],
  'draftRole'
> & {
  getRoleToSave?: (draftRole: RoleManifest) => RoleManifest;
};

export const useSettingsRoleDraft = ({
  roleId,
  getRoleToSave,
  ...saveOptions
}: UseSettingsRoleDraftArgs) => {
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsInitialDraftRole = useSetAtomFamilyState(
    settingsInitialDraftRoleFamilyState,
    roleId,
  );
  const settingsPersistedRole = useAtomFamilyStateValue(
    settingsPersistedRoleFamilyState,
    roleId,
  );

  const { saveDraftRoleToDB } = useSaveDraftRoleToDB({
    ...saveOptions,
    roleId,
    draftRole: getRoleToSave?.(settingsDraftRole) ?? settingsDraftRole,
  });

  const saveDraftRole = async () => {
    const savedRole = await saveDraftRoleToDB();

    setSettingsInitialDraftRole(savedRole.manifest);
    setSettingsDraftRole((currentDraftRole) =>
      isDeeplyEqual(currentDraftRole, settingsDraftRole)
        ? savedRole.manifest
        : currentDraftRole,
    );
  };

  const resetDraftRole = () => {
    if (isDefined(settingsPersistedRole)) {
      setSettingsDraftRole(settingsPersistedRole.manifest);
    }
  };

  return {
    settingsDraftRole,
    setSettingsDraftRole,
    settingsPersistedRole,
    isDraftDirty: isDraftRoleDirty({
      draftRole: settingsDraftRole,
      savedRole: settingsPersistedRole?.manifest,
    }),
    saveDraftRole,
    resetDraftRole,
  };
};
