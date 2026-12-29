import { SettingsRoleActionsSelect } from '@/settings/roles/role-permissions/components/SettingsRoleActionsSelect';
import {
  SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG,
  type SettingsRoleObjectPermissionKey,
} from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { getObjectOperationsWithReadDependency } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperationsWithReadDependency';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

type SettingsRolePermissionsObjectOperationsSelectProps = {
  dropdownId: string;
  selectedOperations: SettingsRoleObjectPermissionKey[];
  onChange: (selectedOperations: SettingsRoleObjectPermissionKey[]) => void;
  disabled?: boolean;
  disabledOperationReasons?: Partial<
    Record<SettingsRoleObjectPermissionKey, string>
  >;
  requiredOperations?: SettingsRoleObjectPermissionKey[];
  requestingApplicationName?: string;
};

export const SettingsRolePermissionsObjectOperationsSelect = ({
  dropdownId,
  selectedOperations,
  onChange,
  disabled = false,
  disabledOperationReasons = {},
  requiredOperations = [],
  requestingApplicationName,
}: SettingsRolePermissionsObjectOperationsSelectProps) => {
  const { t } = useLingui();

  const disabledOperations = SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
    (operation) => isDefined(disabledOperationReasons[operation]),
  );

  const enabledSelectedOperations = SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
    (operation) =>
      !disabledOperations.includes(operation) &&
      (selectedOperations.includes(operation) ||
        requiredOperations.includes(operation)),
  );

  const handleChange = (
    nextSelectedOperations: SettingsRoleObjectPermissionKey[],
  ) => {
    const nextOperations = getObjectOperationsWithReadDependency({
      previousOperations: enabledSelectedOperations,
      disabledOperations,
      nextOperations: nextSelectedOperations,
    });

    onChange(
      SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
        (key) =>
          nextOperations.includes(key) || requiredOperations.includes(key),
      ),
    );
  };

  return (
    <SettingsRoleActionsSelect
      dropdownId={dropdownId}
      options={SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.map((key) => {
        const { label, Icon } =
          SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG[key];

        return {
          value: key,
          label: t(label),
          Icon,
          isLocked:
            disabledOperations.includes(key) ||
            requiredOperations.includes(key),
          description:
            disabledOperationReasons[key] ??
            (requiredOperations.includes(key)
              ? t`Requested by ${requestingApplicationName}`
              : undefined),
        };
      })}
      selectedActions={enabledSelectedOperations}
      onChange={handleChange}
      disabled={disabled}
    />
  );
};
