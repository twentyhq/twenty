import { myConnectedAccountsState } from '@/accounts/states/myConnectedAccountsState';
import { filterActiveConnectedAccountsOfApplication } from '@/accounts/utils/filterActiveConnectedAccountsOfApplication';
import { AppMenuItemIcon } from '@/applications/components/AppMenuItemIcon';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { type SelectCallToActionButton } from '@/ui/input/types/SelectCallToActionButton';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconPlus } from 'twenty-ui/icon';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

export const useApplicationConnectedAccountSelectOptions = (
  applicationId: string | undefined,
) => {
  const { t } = useLingui();
  const myConnectedAccounts = useAtomStateValue(myConnectedAccountsState);
  const hasConnectedAccountsPermission = useHasPermissionFlag(
    PermissionFlagType.CONNECTED_ACCOUNTS,
  );
  const navigateSettings = useNavigateSettings();
  const { closeSidePanelMenu } = useSidePanelMenu();

  const options = filterActiveConnectedAccountsOfApplication({
    connectedAccounts: myConnectedAccounts,
    applicationId,
  }).map((connectedAccount) => ({
    label: connectedAccount.name ?? connectedAccount.handle,
    value: connectedAccount.id,
    LeftComponent: <AppMenuItemIcon applicationId={applicationId} />,
  }));

  const addAccountCallToAction: SelectCallToActionButton | undefined =
    hasConnectedAccountsPermission && isDefined(applicationId)
      ? {
          onClick: () => {
            closeSidePanelMenu();
            navigateSettings(SettingsPath.AppPreferencesApp, {
              applicationId,
            });
          },
          Icon: IconPlus,
          text: t`Add account`,
        }
      : undefined;

  return { options, addAccountCallToAction };
};
