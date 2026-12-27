import { useLingui } from '@lingui/react/macro';
import { IconApps } from 'twenty-ui/icon';

import { AppMenuItemIcon } from '@/applications/components/AppMenuItemIcon';
import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { CommandMenuItemSwitch } from '@/command-menu/components/CommandMenuItemSwitch';
import { CORE_AGENT_ALL_APPLICATIONS_ITEM_ID } from '@/object-core/agents/constants/CoreAgentAllApplicationsItemId';
import { coreAgentSidePanelApplicationIdComponentState } from '@/object-core/agents/states/coreAgentSidePanelApplicationIdComponentState';
import { type CoreAgentApplication } from '@/object-core/agents/types/CoreAgentApplication';
import { getCoreAgentApplicationAccessText } from '@/object-core/agents/utils/getCoreAgentApplicationAccessText';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';
import { useSidePanelSubPageHistory } from '@/side-panel/hooks/useSidePanelSubPageHistory';
import { SidePanelSubPages } from '@/side-panel/types/SidePanelSubPages';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';

type SidePanelCoreAgentApplicationsSectionProps = {
  applications: CoreAgentApplication[];
  isAllApplicationsShown: boolean;
  canAccessAllApplications: boolean;
  onCanAccessAllApplicationsChange: (canAccessAllApplications: boolean) => void;
  isReadOnly: boolean;
};

export const SidePanelCoreAgentApplicationsSection = ({
  applications,
  isAllApplicationsShown,
  canAccessAllApplications,
  onCanAccessAllApplicationsChange,
  isReadOnly,
}: SidePanelCoreAgentApplicationsSectionProps) => {
  const { t } = useLingui();
  const { navigateToSidePanelSubPage } = useSidePanelSubPageHistory();
  const setCoreAgentSidePanelApplicationId = useSetAtomComponentState(
    coreAgentSidePanelApplicationIdComponentState,
  );

  const openApplication = ({ id, name }: CoreAgentApplication) => {
    setCoreAgentSidePanelApplicationId(id);
    navigateToSidePanelSubPage(SidePanelSubPages.CoreAgentApplication, name);
  };

  return (
    <CommandMenuItemSectionGroup heading={t`Apps`} Icon={IconApps}>
      {isAllApplicationsShown && (
        <SelectableListItem
          itemId={CORE_AGENT_ALL_APPLICATIONS_ITEM_ID}
          onEnter={() => {
            if (!isReadOnly) {
              onCanAccessAllApplicationsChange(!canAccessAllApplications);
            }
          }}
        >
          <CommandMenuItemSwitch
            id={CORE_AGENT_ALL_APPLICATIONS_ITEM_ID}
            LeftIcon={IconApps}
            text={t(
              SETTINGS_ROLE_FORM_DEFINITION.canAccessAllApplications.label,
            )}
            description={t`Including apps installed later`}
            checked={canAccessAllApplications}
            onCheckedChange={onCanAccessAllApplicationsChange}
            disabled={isReadOnly}
          />
        </SelectableListItem>
      )}
      {applications.map((application) => (
        <SelectableListItem
          key={application.id}
          itemId={application.id}
          onEnter={() => openApplication(application)}
        >
          <CommandMenuItem
            id={application.id}
            label={application.name}
            description={getCoreAgentApplicationAccessText(application)}
            contextualTextPosition="right"
            LeftComponent={<AppMenuItemIcon applicationId={application.id} />}
            hasSubMenu
            onClick={() => openApplication(application)}
          />
        </SelectableListItem>
      ))}
    </CommandMenuItemSectionGroup>
  );
};
