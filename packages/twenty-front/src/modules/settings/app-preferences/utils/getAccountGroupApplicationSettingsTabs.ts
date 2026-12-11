import { getApplicationDisplayName } from '@/applications/utils/getApplicationDisplayName';
import { type CurrentWorkspace } from '@/auth/states/currentWorkspaceState';
import { type AccountGroupApplicationSettingsTab } from '@/settings/app-preferences/types/AccountGroupApplicationSettingsTab';
import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { hasApplicationVariablesTab } from '@/settings/applications/utils/hasApplicationVariablesTab';
import { t } from '@lingui/core/macro';
import { IconAdjustments, type IconComponent } from 'twenty-ui/icon';

export const getAccountGroupApplicationSettingsTabs = ({
  applicationsWithSettings,
  currentWorkspace,
  getIcon,
}: {
  applicationsWithSettings: ApplicationWithPreferences[];
  currentWorkspace: Pick<CurrentWorkspace, 'workspaceCustomApplication'> | null;
  getIcon: ({
    iconKey,
    defaultIconKey,
  }: {
    iconKey: string | null;
    defaultIconKey: string;
  }) => IconComponent;
}): AccountGroupApplicationSettingsTab[] =>
  applicationsWithSettings.flatMap(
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
            kind: 'variables',
            applicationWithPreferences,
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
          kind: 'customSettings',
          applicationWithPreferences,
          frontComponentId: settingsMenuItem.frontComponentId,
          tab: {
            id: settingsMenuItem.universalIdentifier,
            title:
              settingsMenuItems.length > 1
                ? t`${applicationName}: ${settingsMenuItemTitle}`
                : applicationName,
            Icon: getIcon({
              iconKey: settingsMenuItem.icon,
              defaultIconKey: 'IconAdjustments',
            }),
          },
        };
      });
    },
  );
