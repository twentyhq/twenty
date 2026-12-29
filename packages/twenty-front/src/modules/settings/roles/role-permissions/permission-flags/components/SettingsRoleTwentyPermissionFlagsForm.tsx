import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { SettingsRolePermissionFlagsForm } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRolePermissionFlagsForm';
import { TWENTY_ROLE_PERMISSION_FLAGS_PAGES } from '@/settings/roles/role-permissions/permission-flags/constants/TwentyRolePermissionFlagsPages';
import { useTwentyStandardApplicationId } from '@/settings/roles/role-permissions/permission-flags/hooks/useTwentyStandardApplicationId';
import { shouldShowAllAccessSwitch } from '@/settings/roles/role-permissions/permission-flags/utils/shouldShowAllAccessSwitch';
import { useEditableApplicationGrant } from '@/settings/roles/hooks/useEditableApplicationGrant';
import { isRoleSwitchRequiredByApplication } from '@/settings/roles/role-permissions/permission-flags/utils/isRoleSwitchRequiredByApplication';
import { useSettingsRoleEditability } from '@/settings/roles/hooks/useSettingsRoleEditability';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useLingui } from '@lingui/react/macro';
import { type PermissionFlagPermissionType } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { useTheme } from 'twenty-ui/theme';

type SettingsRoleTwentyPermissionFlagsFormProps = {
  roleId: string;
  permissionType: PermissionFlagPermissionType;
};

export const SettingsRoleTwentyPermissionFlagsForm = ({
  roleId,
  permissionType,
}: SettingsRoleTwentyPermissionFlagsFormProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const settingsDraftRole = useAtomFamilyStateValue(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );
  const { isRoleEditable } = useSettingsRoleEditability(roleId);
  const editableApplicationGrant = useEditableApplicationGrant(roleId);
  const twentyStandardApplicationId = useTwentyStandardApplicationId();

  const {
    label,
    description,
    Icon,
    allAccessField,
    allAccessLabel,
    allAccessDescription,
  } = TWENTY_ROLE_PERMISSION_FLAGS_PAGES[permissionType];
  const hasAllAccess = settingsDraftRole[allAccessField] ?? false;
  const requestingApplicationName =
    editableApplicationGrant?.constraints.applicationName;
  const isAllAccessRequired = isRoleSwitchRequiredByApplication({
    applicationGrantConstraints: editableApplicationGrant?.constraints,
    roleSwitch: allAccessField,
  });

  return (
    <SettingsRolePermissionFlagsForm
      roleId={roleId}
      title={t(label)}
      icon={<Icon size={theme.icon.size.md} stroke={theme.icon.stroke.sm} />}
      description={t(description)}
      accessSwitches={
        shouldShowAllAccessSwitch({ role: settingsDraftRole, hasAllAccess }) ? (
          <SettingsOptionCardContentSwitch
            Icon={Icon}
            title={t(allAccessLabel)}
            description={
              isAllAccessRequired
                ? t`Requested by ${requestingApplicationName}`
                : t(allAccessDescription)
            }
            checked={hasAllAccess}
            disabled={
              (!isRoleEditable && !isDefined(editableApplicationGrant)) ||
              isAllAccessRequired
            }
            onChange={() =>
              setSettingsDraftRole((currentSettingsDraftRole) => ({
                ...currentSettingsDraftRole,
                [allAccessField]: !hasAllAccess,
              }))
            }
          />
        ) : undefined
      }
      applicationId={twentyStandardApplicationId}
      permissionType={permissionType}
      access={{
        canAccessApplication: true,
        canAccessAllPermissionFlags: hasAllAccess,
      }}
    />
  );
};
