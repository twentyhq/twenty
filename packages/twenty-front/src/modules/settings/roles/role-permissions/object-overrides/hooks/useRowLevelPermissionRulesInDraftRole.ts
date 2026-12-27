import { type RowLevelRecordsPermissionsManifest } from 'twenty-shared/application';
import { v7 } from 'uuid';

import { getRoleWithUpdatedObject } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithUpdatedObject';
import { getRoleWithUpdatedRule } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithUpdatedRule';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

export const useRowLevelPermissionRulesInDraftRole = ({
  roleId,
  objectUniversalIdentifier,
}: {
  roleId: string;
  objectUniversalIdentifier: string;
}) => {
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );

  const createRule = () => {
    const ruleUniversalIdentifier = v7();

    setSettingsDraftRole((currentSettingsDraftRole) =>
      getRoleWithUpdatedObject({
        role: currentSettingsDraftRole,
        objectUniversalIdentifier,
        getUpdatedObject: (object) => ({
          ...object,
          rowLevelRecordsPermissions: [
            ...(object.rowLevelRecordsPermissions ?? []),
            {
              universalIdentifier: ruleUniversalIdentifier,
              canReadRecords: true,
              canCreateRecords: false,
              canUpdateRecords: false,
              canSoftDeleteRecords: false,
              canDestroyRecords: false,
            },
          ],
        }),
      }),
    );

    return ruleUniversalIdentifier;
  };

  const updateRule = ({
    ruleUniversalIdentifier,
    getUpdatedRule,
  }: {
    ruleUniversalIdentifier: string;
    getUpdatedRule: (
      rule: RowLevelRecordsPermissionsManifest,
    ) => RowLevelRecordsPermissionsManifest;
  }) =>
    setSettingsDraftRole((currentSettingsDraftRole) =>
      getRoleWithUpdatedRule({
        role: currentSettingsDraftRole,
        objectUniversalIdentifier,
        ruleUniversalIdentifier,
        getUpdatedRule,
      }),
    );

  const deleteRule = (ruleUniversalIdentifier: string) =>
    setSettingsDraftRole((currentSettingsDraftRole) =>
      getRoleWithUpdatedObject({
        role: currentSettingsDraftRole,
        objectUniversalIdentifier,
        getUpdatedObject: (object) => ({
          ...object,
          rowLevelRecordsPermissions: object.rowLevelRecordsPermissions?.filter(
            ({ universalIdentifier }) =>
              universalIdentifier !== ruleUniversalIdentifier,
          ),
        }),
      }),
    );

  return { createRule, updateRule, deleteRule };
};
