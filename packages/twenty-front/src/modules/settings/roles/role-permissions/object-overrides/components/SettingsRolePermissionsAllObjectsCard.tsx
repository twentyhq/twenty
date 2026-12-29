import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { StyledSettingsSelectGroup } from '@/settings/components/SettingsOptions/StyledSettingsSelectGroup';
import { SettingsRolePermissionsObjectOperationsSelect } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectOperationsSelect';
import { ALL_OBJECTS_SELECT_WIDTH } from '@/settings/roles/role-permissions/object-overrides/constants/AllObjectsSelectWidth';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';
import { getRecordsGrantWithOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantWithOperations';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useLingui } from '@lingui/react/macro';
import { IconDatabase } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';

type SettingsRolePermissionsAllObjectsCardProps = {
  roleId: string;
  isEditable: boolean;
  requiredOperations?: SettingsRoleObjectPermissionKey[];
  requestingApplicationName?: string;
};

export const SettingsRolePermissionsAllObjectsCard = ({
  roleId,
  isEditable,
  requiredOperations,
  requestingApplicationName,
}: SettingsRolePermissionsAllObjectsCardProps) => {
  const { t } = useLingui();
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );

  const handleChange = (
    selectedOperations: SettingsRoleObjectPermissionKey[],
  ) => {
    setSettingsDraftRole((currentSettingsDraftRole) => ({
      ...currentSettingsDraftRole,
      recordsPermissions: getRecordsGrantWithOperations({
        recordsGrant: currentSettingsDraftRole.recordsPermissions,
        operations: selectedOperations,
      }),
    }));
  };

  return (
    <StyledSettingsSelectGroup controlWidth={ALL_OBJECTS_SELECT_WIDTH}>
      <Card.Root>
        <SettingsOptionCardContentSelect
          Icon={IconDatabase}
          title={t(SETTINGS_ROLE_FORM_DEFINITION.recordPermissions.label)}
          description={t`Applies to all objects before overrides`}
        >
          <SettingsRolePermissionsObjectOperationsSelect
            dropdownId={`settings-role-all-objects-actions-${roleId}`}
            selectedOperations={getObjectOperations({
              role: settingsDraftRole,
            })}
            onChange={handleChange}
            disabled={!isEditable}
            requiredOperations={requiredOperations}
            requestingApplicationName={requestingApplicationName}
          />
        </SettingsOptionCardContentSelect>
      </Card.Root>
    </StyledSettingsSelectGroup>
  );
};
