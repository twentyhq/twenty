import { useLingui } from '@lingui/react/macro';
import { IconApps } from 'twenty-ui/icon';

import { AI_PERMISSIONS_ALL_APPLICATIONS_ITEM_ID } from '@/ai/permissions/constants/AiPermissionsAllApplicationsItemId';
import { type AiPermissionsApplication } from '@/ai/permissions/types/AiPermissionsApplication';
import { getAiPermissionsApplicationAccessText } from '@/ai/permissions/utils/getAiPermissionsApplicationAccessText';
import { AppMenuItemIcon } from '@/applications/components/AppMenuItemIcon';
import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { CommandMenuItemSwitch } from '@/command-menu/components/CommandMenuItemSwitch';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';

type AiPermissionsApplicationsSectionProps = {
  applications: AiPermissionsApplication[];
  isAllApplicationsShown: boolean;
  canAccessAllApplications: boolean;
  isReadOnly: boolean;
  onAllApplicationsToggle: () => void;
  onApplicationOpen: (applicationId: string) => void;
};

export const AiPermissionsApplicationsSection = ({
  applications,
  isAllApplicationsShown,
  canAccessAllApplications,
  isReadOnly,
  onAllApplicationsToggle,
  onApplicationOpen,
}: AiPermissionsApplicationsSectionProps) => {
  const { t } = useLingui();

  return (
    <CommandMenuItemSectionGroup heading={t`Apps`} Icon={IconApps}>
      {isAllApplicationsShown && (
        <SelectableListItem
          itemId={AI_PERMISSIONS_ALL_APPLICATIONS_ITEM_ID}
          onEnter={() => {
            if (!isReadOnly) {
              onAllApplicationsToggle();
            }
          }}
        >
          <CommandMenuItemSwitch
            id={AI_PERMISSIONS_ALL_APPLICATIONS_ITEM_ID}
            LeftIcon={IconApps}
            text={t(
              SETTINGS_ROLE_FORM_DEFINITION.canAccessAllApplications.label,
            )}
            description={t`Including apps installed later`}
            checked={canAccessAllApplications}
            onCheckedChange={onAllApplicationsToggle}
            disabled={isReadOnly}
          />
        </SelectableListItem>
      )}
      {applications.map((application) => (
        <SelectableListItem
          key={application.id}
          itemId={application.id}
          onEnter={() => onApplicationOpen(application.id)}
        >
          <CommandMenuItem
            id={application.id}
            label={application.name}
            description={getAiPermissionsApplicationAccessText(application)}
            contextualTextPosition="right"
            LeftComponent={<AppMenuItemIcon applicationId={application.id} />}
            hasSubMenu
            onClick={() => onApplicationOpen(application.id)}
          />
        </SelectableListItem>
      ))}
    </CommandMenuItemSectionGroup>
  );
};
