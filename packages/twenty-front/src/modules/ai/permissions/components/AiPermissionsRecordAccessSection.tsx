import { useLingui } from '@lingui/react/macro';
import { type RolePermissionGrants } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';

import { getAiPermissionsRecordAccessItemId } from '@/ai/permissions/utils/getAiPermissionsRecordAccessItemId';
import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { CommandMenuItemSwitch } from '@/command-menu/components/CommandMenuItemSwitch';
import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import {
  SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG,
  type SettingsRoleObjectPermissionKey,
} from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { useObjectDisabledOperations } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectDisabledOperations';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';
import { getObjectOperationsWithReadDependency } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperationsWithReadDependency';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';

type AiPermissionsRecordAccessSectionProps = {
  heading: string;
  Icon?: IconComponent;
  objectMetadataItem?: EnrichedObjectMetadataItem;
  grants: Pick<RolePermissionGrants, 'recordsPermissions'>;
  isReadOnly: boolean;
  onOperationsChange: (operations: SettingsRoleObjectPermissionKey[]) => void;
};

export const AiPermissionsRecordAccessSection = ({
  heading,
  Icon,
  objectMetadataItem,
  grants,
  isReadOnly,
  onOperationsChange,
}: AiPermissionsRecordAccessSectionProps) => {
  const { t } = useLingui();
  const { disabledOperations, disabledOperationReasons } =
    useObjectDisabledOperations(objectMetadataItem);

  const objectMetadataId = objectMetadataItem?.id;

  const operations = getObjectOperations({
    role: grants,
    objectUniversalIdentifier: objectMetadataItem?.universalIdentifier,
    disabledOperations,
  });

  const toggleOperation = (operation: SettingsRoleObjectPermissionKey) =>
    onOperationsChange(
      getObjectOperationsWithReadDependency({
        previousOperations: operations,
        nextOperations: operations.includes(operation)
          ? operations.filter(
              (grantedOperation) => grantedOperation !== operation,
            )
          : [...operations, operation],
        disabledOperations,
      }),
    );

  return (
    <CommandMenuItemSectionGroup
      heading={heading}
      Icon={Icon}
      context={
        isDefined(objectMetadataItem)
          ? {
              icon: (
                <ObjectMetadataIcon objectMetadataItem={objectMetadataItem} />
              ),
            }
          : undefined
      }
    >
      {SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.map((operation) => {
        const itemId = getAiPermissionsRecordAccessItemId({
          objectMetadataId,
          operation,
        });
        const { Icon: OperationIcon, label } =
          SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG[operation];
        const disabledReason = disabledOperationReasons[operation];
        const isDisabled = isReadOnly || isDefined(disabledReason);

        return (
          <SelectableListItem
            key={itemId}
            itemId={itemId}
            onEnter={() => {
              if (!isDisabled) {
                toggleOperation(operation);
              }
            }}
          >
            <CommandMenuItemSwitch
              id={itemId}
              LeftIcon={OperationIcon}
              text={t(label)}
              description={disabledReason}
              checked={operations.includes(operation)}
              onCheckedChange={() => toggleOperation(operation)}
              disabled={isDisabled}
            />
          </SelectableListItem>
        );
      })}
    </CommandMenuItemSectionGroup>
  );
};
