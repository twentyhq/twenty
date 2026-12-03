import { SettingsAccountGroupUsedBy } from '@/settings/app-preferences/components/SettingsAccountGroupUsedBy';
import { SettingsAppPreferencesRowDropdownMenu } from '@/settings/app-preferences/components/SettingsAppPreferencesRowDropdownMenu';
import { SettingsConnectedAccountName } from '@/settings/accounts/components/SettingsConnectedAccountName';
import { SettingsApplicationConnectionStatus } from '@/settings/applications/components/SettingsApplicationConnectionStatus';
import { SettingsConnectedAccountSyncStatus } from '@/settings/app-preferences/components/SettingsConnectedAccountSyncStatus';
import { SettingsBuiltInAccountAppPermissionsCell } from '@/settings/app-preferences/components/SettingsBuiltInAccountAppPermissionsCell';
import { type ConnectedAccountGroup } from '@/settings/app-preferences/types/ConnectedAccountGroup';
import { type BuiltInAccountApp } from '@/settings/app-preferences/types/BuiltInAccountApp';
import { getConnectedAccountSettingsChannels } from '@/settings/app-preferences/utils/getConnectedAccountSettingsChannels';
import { SettingsApplicationTableRow } from '@/settings/applications/components/SettingsApplicationTableRow';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';

type SettingsAccountGroupTableRowProps = {
  group: ConnectedAccountGroup;
  hasApplicationSettings: boolean;
  builtInAccountApp?: BuiltInAccountApp;
  connectionProviderLogoUrl?: string | null;
};

export const SettingsAccountGroupTableRow = ({
  group,
  hasApplicationSettings,
  builtInAccountApp,
  connectionProviderLogoUrl,
}: SettingsAccountGroupTableRowProps) => {
  const { builtInAccount } = group;

  const appAccount = group.appAccounts[0];
  const account = builtInAccount ?? appAccount;
  const { messageChannel, calendarChannel } =
    getConnectedAccountSettingsChannels(builtInAccount);
  const hasSettings =
    isDefined(messageChannel) ||
    isDefined(calendarChannel) ||
    hasApplicationSettings;

  return (
    <SettingsApplicationTableRow
      middleColumn="status"
      hasActionMenu
      link={
        hasSettings
          ? getSettingsPath(SettingsPath.AppPreferencesAccountDetail, {
              connectedAccountId: group.id,
            })
          : undefined
      }
      name={
        isDefined(account) && (
          <SettingsConnectedAccountName
            connectedAccount={account}
            connectionProviderLogoUrl={connectionProviderLogoUrl}
          />
        )
      }
      middle={
        isDefined(builtInAccount) ? (
          <SettingsConnectedAccountSyncStatus account={builtInAccount} />
        ) : (
          isDefined(appAccount) && (
            <SettingsApplicationConnectionStatus connection={appAccount} />
          )
        )
      }
      details={
        isDefined(builtInAccountApp) ? (
          <SettingsBuiltInAccountAppPermissionsCell
            builtInAccountApp={builtInAccountApp}
            account={builtInAccount}
          />
        ) : (
          <SettingsAccountGroupUsedBy group={group} />
        )
      }
      detailsAlign={isDefined(builtInAccountApp) ? 'left' : 'right'}
      shouldShowDetailsOnMobile
      action={
        <SettingsAppPreferencesRowDropdownMenu
          group={group}
          hasAccountSettings={hasSettings}
          builtInAccountApp={builtInAccountApp}
        />
      }
    />
  );
};
