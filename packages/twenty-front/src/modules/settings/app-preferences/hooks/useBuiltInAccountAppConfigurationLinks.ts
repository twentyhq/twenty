import { type SettingsApplicationConfigurationLink } from '@/settings/applications/components/SettingsApplicationConfigurationSection';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { SETTINGS_COMMUNICATION_PAGE } from '@/settings/workspace/constants/SettingsCommunicationPage';
import { SETTINGS_COMMUNICATION_SECTION_IDS } from '@/settings/workspace/constants/SettingsCommunicationSectionIds';
import { SETTINGS_COMMUNICATION_TABS } from '@/settings/workspace/constants/SettingsCommunicationTabs';
import { useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath } from 'twenty-shared/utils';
import { IconForbid, IconRefresh } from 'twenty-ui/icon';
import { PermissionFlagType } from '~/generated-metadata/graphql';

const EMAILS_TAB =
  SETTINGS_COMMUNICATION_PAGE.tabs[SETTINGS_COMMUNICATION_TABS.TABS_IDS.EMAILS];

export const useBuiltInAccountAppConfigurationLinks =
  (): SettingsApplicationConfigurationLink[] => {
    const { t } = useLingui();
    const canManageWorkspace = useHasPermissionFlag(
      PermissionFlagType.WORKSPACE,
    );

    if (!canManageWorkspace) {
      return [];
    }

    return [
      {
        id: SETTINGS_COMMUNICATION_SECTION_IDS.SYNC,
        title: t(
          EMAILS_TAB.sections[SETTINGS_COMMUNICATION_SECTION_IDS.SYNC].label,
        ),
        Icon: IconRefresh,
        to: getSettingsPath(
          SettingsPath.WorkspaceCommunications,
          undefined,
          undefined,
          `${SETTINGS_COMMUNICATION_TABS.TABS_IDS.EMAILS}/${SETTINGS_COMMUNICATION_SECTION_IDS.SYNC}`,
        ),
      },
      {
        id: SETTINGS_COMMUNICATION_SECTION_IDS.BLOCKLIST,
        title: t(
          EMAILS_TAB.sections[SETTINGS_COMMUNICATION_SECTION_IDS.BLOCKLIST]
            .label,
        ),
        Icon: IconForbid,
        to: getSettingsPath(SettingsPath.WorkspaceBlocklist),
      },
    ];
  };
