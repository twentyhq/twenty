import { getApplicationDisplayName } from '@/applications/utils/getApplicationDisplayName';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useApplicationsWithPreferences } from '@/settings/app-preferences/hooks/useApplicationsWithPreferences';
import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { type ConnectedAccountGroup } from '@/settings/app-preferences/types/ConnectedAccountGroup';
import { getAccountGroupApplicationsWithSettings } from '@/settings/app-preferences/utils/getAccountGroupApplicationsWithSettings';
import { hasApplicationVariablesTab } from '@/settings/applications/utils/hasApplicationVariablesTab';
import { type SingleTabProps } from '@/ui/layout/tab-list/types/SingleTabProps';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconAdjustments } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';

type AccountGroupApplicationSettingsTab = {
  tab: SingleTabProps;
  applicationWithPreferences: ApplicationWithPreferences;
  // Null for an app without a settings page, whose tab lists its variables.
  frontComponentId: string | null;
};

export const useAccountGroupApplicationSettingsTabs = (
  group: ConnectedAccountGroup | undefined,
) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { applicationsWithPreferences, loading } =
    useApplicationsWithPreferences();

  const applicationsWithSettings = isDefined(group)
    ? getAccountGroupApplicationsWithSettings({
        group,
        applicationsWithPreferences,
      })
    : [];

  const applicationSettingsTabs = applicationsWithSettings.flatMap(
    (applicationWithPreferences): AccountGroupApplicationSettingsTab[] => {
      const { application, settingsMenuItems, variables } =
        applicationWithPreferences;
      const applicationName = getApplicationDisplayName({
        application,
        currentWorkspace,
      });

      if (
        hasApplicationVariablesTab({
          settingsMenuItems,
          displayedApplicationVariables: variables,
        })
      ) {
        return [
          {
            applicationWithPreferences,
            frontComponentId: null,
            tab: {
              id: application.universalIdentifier,
              title: applicationName,
              Icon: IconAdjustments,
            },
          },
        ];
      }

      return settingsMenuItems.map((settingsMenuItem) => {
        const settingsMenuItemTitle = settingsMenuItem.title;

        return {
          applicationWithPreferences,
          frontComponentId: settingsMenuItem.frontComponentId,
          tab: {
            id: settingsMenuItem.universalIdentifier,
            title:
              settingsMenuItems.length > 1
                ? t`${applicationName}: ${settingsMenuItemTitle}`
                : applicationName,
            Icon: getIcon(settingsMenuItem.icon, 'IconAdjustments'),
          },
        };
      });
    },
  );

  return { applicationSettingsTabs, loading };
};
