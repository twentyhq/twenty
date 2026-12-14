import { useLingui } from '@lingui/react/macro';

import { type MessageChannel } from '@/accounts/types/MessageChannel';
import { useMyMessageChannels } from '@/settings/accounts/hooks/useMyMessageChannels';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { SettingsTableListSection } from '@/settings/components/SettingsTableListSection';
import { SettingsWorkspaceEmailChannelDomainStatusCell } from '@/settings/workspace/components/SettingsWorkspaceEmailChannelDomainStatusCell';
import { SettingsWorkspaceEmailGroupSourceCell } from '@/settings/workspace/components/SettingsWorkspaceEmailGroupSourceCell';
import { SETTINGS_COMMUNICATION_PAGE } from '@/settings/workspace/constants/SettingsCommunicationPage';
import { SETTINGS_COMMUNICATION_SECTION_IDS } from '@/settings/workspace/constants/SettingsCommunicationSectionIds';
import { SETTINGS_COMMUNICATION_TABS } from '@/settings/workspace/constants/SettingsCommunicationTabs';
import { MessageChannelType, SettingsPath } from 'twenty-shared/types';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

const CHANNELS_SECTION =
  SETTINGS_COMMUNICATION_PAGE.tabs[SETTINGS_COMMUNICATION_TABS.TABS_IDS.EMAILS]
    .sections[SETTINGS_COMMUNICATION_SECTION_IDS.CHANNELS];

export const SettingsWorkspaceEmailGroupSection = () => {
  const { t } = useLingui();
  const navigateSettings = useNavigateSettings();
  const { channels } = useMyMessageChannels();

  const emailGroupChannels = channels.filter(
    (channel) => channel.type === MessageChannelType.EMAIL_GROUP,
  );

  return (
    <SettingsSectionAnchor
      sectionId={SETTINGS_COMMUNICATION_SECTION_IDS.CHANNELS}
    >
      <SettingsTableListSection<MessageChannel>
        title={t(CHANNELS_SECTION.label)}
        description={t`Addresses your workspace uses to send and receive email from shared inboxes`}
        items={emailGroupChannels}
        columns={[
          { label: t`Email`, Cell: SettingsWorkspaceEmailGroupSourceCell },
          {
            label: t`Domain`,
            align: 'right',
            Cell: SettingsWorkspaceEmailChannelDomainStatusCell,
          },
        ]}
        gridAutoColumns="1fr 1fr"
        showRowChevron
        onRowClick={(channel) =>
          navigateSettings(SettingsPath.EmailGroupChannelDetail, {
            messageChannelId: channel.id,
          })
        }
        footerButtonLabel={t`Add email channel`}
        onFooterButtonClick={() =>
          navigateSettings(SettingsPath.NewEmailGroupChannel)
        }
      />
    </SettingsSectionAnchor>
  );
};
