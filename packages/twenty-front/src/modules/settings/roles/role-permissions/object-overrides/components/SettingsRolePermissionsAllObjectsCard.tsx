import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { StyledSettingsSelectGroup } from '@/settings/components/SettingsOptions/StyledSettingsSelectGroup';
import { SettingsRolePermissionsObjectOperationsSelect } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectOperationsSelect';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { useRequiredObjectOperations } from '@/settings/roles/role-permissions/object-overrides/hooks/useRequiredObjectOperations';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';
import { getRecordsGrantWithOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantWithOperations';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useLingui } from '@lingui/react/macro';
import { IconDatabase } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';

const ALL_OBJECTS_SELECT_WIDTH = 312;

type SettingsRolePermissionsAllObjectsCardProps = {
  roleId: string;
  isEditable: boolean;
};

export const SettingsRolePermissionsAllObjectsCard = ({
  roleId,
  isEditable,
}: SettingsRolePermissionsAllObjectsCardProps) => {
  const { t } = useLingui();
  const { getRequiredOperations, requiredReason } =
    useRequiredObjectOperations();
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
            requiredOperations={getRequiredOperations()}
            requiredOperationReason={requiredReason}
          />
        </SettingsOptionCardContentSelect>
      </Card.Root>
    </StyledSettingsSelectGroup>
  );
};
