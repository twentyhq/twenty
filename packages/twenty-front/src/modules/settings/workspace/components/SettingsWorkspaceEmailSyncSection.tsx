import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { SETTINGS_COMMUNICATION_PAGE } from '@/settings/workspace/constants/SettingsCommunicationPage';
import { SETTINGS_COMMUNICATION_SECTION_IDS } from '@/settings/workspace/constants/SettingsCommunicationSectionIds';
import { SETTINGS_COMMUNICATION_TABS } from '@/settings/workspace/constants/SettingsCommunicationTabs';
import { useUpdateCurrentWorkspace } from '@/settings/workspace/hooks/useUpdateCurrentWorkspace';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { Section } from 'twenty-ui/components/layout';
import { IconMail } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';

const SYNC_SECTION =
  SETTINGS_COMMUNICATION_PAGE.tabs[SETTINGS_COMMUNICATION_TABS.TABS_IDS.EMAILS]
    .sections[SETTINGS_COMMUNICATION_SECTION_IDS.SYNC];

export const SettingsWorkspaceEmailSyncSection = () => {
  const { t } = useLingui();

  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { updateCurrentWorkspace } = useUpdateCurrentWorkspace();

  return (
    <SettingsSectionAnchor sectionId={SETTINGS_COMMUNICATION_SECTION_IDS.SYNC}>
      <Section.Root>
        <Section.Header
          title={t(SYNC_SECTION.label)}
          description={t`Control what the workspace imports from connected mailboxes and calendars`}
        />
        <Card.Root>
          <SettingsOptionCardContentSwitch
            Icon={IconMail}
            title={t`Sync Internal Emails`}
            description={t`Include emails where all participants share the same domain.`}
            checked={currentWorkspace?.isInternalImportEnabled ?? false}
            onChange={(checked) =>
              updateCurrentWorkspace({ isInternalImportEnabled: checked })
            }
          />
        </Card.Root>
      </Section.Root>
    </SettingsSectionAnchor>
  );
};
