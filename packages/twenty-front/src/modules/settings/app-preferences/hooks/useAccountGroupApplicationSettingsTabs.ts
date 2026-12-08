import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useApplicationsWithPreferences } from '@/settings/app-preferences/hooks/useApplicationsWithPreferences';
import { type ConnectedAccountGroup } from '@/settings/app-preferences/types/ConnectedAccountGroup';
import { getAccountGroupApplicationSettingsTabs } from '@/settings/app-preferences/utils/getAccountGroupApplicationSettingsTabs';
import { getAccountGroupApplicationsWithSettings } from '@/settings/app-preferences/utils/getAccountGroupApplicationsWithSettings';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';

export const useAccountGroupApplicationSettingsTabs = (
  group: ConnectedAccountGroup | undefined,
) => {
  const { getIcon } = useIcons();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { applicationsWithPreferences, loading } =
    useApplicationsWithPreferences();

  const applicationSettingsTabs = isDefined(group)
    ? getAccountGroupApplicationSettingsTabs({
        applicationsWithSettings: getAccountGroupApplicationsWithSettings({
          group,
          applicationsWithPreferences,
        }),
        currentWorkspace,
        getIcon: ({ iconKey, defaultIconKey }) =>
          getIcon(iconKey, defaultIconKey),
      })
    : [];

  return { applicationSettingsTabs, loading };
};
