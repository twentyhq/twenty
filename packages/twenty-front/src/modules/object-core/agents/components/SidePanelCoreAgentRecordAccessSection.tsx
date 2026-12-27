import { useLingui } from '@lingui/react/macro';
import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { type IconComponent } from 'twenty-ui/icon';

import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { CommandMenuItemSwitch } from '@/command-menu/components/CommandMenuItemSwitch';
import { getCoreAgentRecordAccessItemId } from '@/object-core/agents/utils/getCoreAgentRecordAccessItemId';
import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useObjectDisabledOperations } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectDisabledOperations';
import {
  SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG,
  type SettingsRoleObjectPermissionKey,
} from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';
import { getOperationLabel } from '@/settings/roles/role-permissions/object-overrides/utils/getOperationLabel';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';

type SidePanelCoreAgentRecordAccessSectionProps = {
  heading: string;
  Icon?: IconComponent;
  objectMetadataItem?: EnrichedObjectMetadataItem;
  role: RoleManifest | undefined;
  isReadOnly: boolean;
  onOperationChange: ({
    operation,
    isEnabled,
  }: {
    operation: SettingsRoleObjectPermissionKey;
    isEnabled: boolean;
  }) => void;
};

export const SidePanelCoreAgentRecordAccessSection = ({
  heading,
  Icon,
  objectMetadataItem,
  role,
  isReadOnly,
  onOperationChange,
}: SidePanelCoreAgentRecordAccessSectionProps) => {
  const { t } = useLingui();
  const { disabledOperations, disabledOperationReasons } =
    useObjectDisabledOperations(objectMetadataItem);

  const objectMetadataId = objectMetadataItem?.id;

  const enabledOperations = isDefined(role)
    ? getObjectOperations({
        role,
        objectUniversalIdentifier: objectMetadataItem?.universalIdentifier,
        disabledOperations,
      })
    : [];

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
        const { Icon: OperationIcon, label } =
          SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG[operation];
        const itemId = getCoreAgentRecordAccessItemId({
          objectMetadataId,
          operation,
        });
        const isEnabled = enabledOperations.includes(operation);
        const disabledReason = disabledOperationReasons[operation];
        const isDisabled = isReadOnly || isDefined(disabledReason);

        return (
          <SelectableListItem
            key={itemId}
            itemId={itemId}
            onEnter={() => {
              if (!isDisabled) {
                onOperationChange({ operation, isEnabled: !isEnabled });
              }
            }}
          >
            <CommandMenuItemSwitch
              id={itemId}
              LeftIcon={OperationIcon}
              text={
                isDefined(objectMetadataId)
                  ? t(label)
                  : getOperationLabel({
                      operation,
                      objectLabel: t`all records`,
                    })
              }
              description={disabledReason}
              checked={isEnabled}
              onCheckedChange={(isChecked) =>
                onOperationChange({ operation, isEnabled: isChecked })
              }
              disabled={isDisabled}
            />
          </SelectableListItem>
        );
      })}
    </CommandMenuItemSectionGroup>
  );
};
