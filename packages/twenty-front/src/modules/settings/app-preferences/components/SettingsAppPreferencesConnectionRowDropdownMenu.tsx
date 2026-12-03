import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { SettingsConnectedAccountName } from '@/settings/accounts/components/SettingsConnectedAccountName';
import { SettingsAppPreferencesRemoveConnectionDialog } from '@/settings/app-preferences/components/SettingsAppPreferencesRemoveConnectionDialog';
import { useStartAppConnection } from '@/settings/applications/hooks/useStartAppConnection';
import { isApplicationConnectionReconnectNeeded } from '@/settings/applications/utils/isApplicationConnectionReconnectNeeded';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useLingui } from '@lingui/react/macro';
import { LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconDotsVertical, IconRefresh, IconTrash } from 'twenty-ui/icon';

type SettingsAppPreferencesConnectionRowDropdownMenuProps = {
  applicationId: string;
  connectionProviderName: string;
  connectionProviderType: string;
  connectionProviderLogoUrl?: string | null;
  connection: ConnectedAccount;
  canStartAuthorization: boolean;
  reconnectRedirectLocation: string;
};

export const SettingsAppPreferencesConnectionRowDropdownMenu = ({
  applicationId,
  connectionProviderName,
  connectionProviderType,
  connectionProviderLogoUrl,
  connection,
  canStartAuthorization,
  reconnectRedirectLocation,
}: SettingsAppPreferencesConnectionRowDropdownMenuProps) => {
  const { t } = useLingui();
  const { startAppConnection } = useStartAppConnection();
  const { openDialog } = useDialog();
  const removeDialogId = `remove-app-connection-modal-${connection.id}`;

  return (
    <>
      <DropdownRoot
        type="menu"
        dropdownId={`settings-app-connection-row-${connection.id}`}
      >
        <Dropdown.Trigger
          render={
            <LightIconButton emphasis="subtle" aria-label={t`More options`}>
              <IconDotsVertical />
            </LightIconButton>
          }
        />
        <DropdownContent side="right" align="start">
          <Dropdown.Section>
            {canStartAuthorization &&
              isApplicationConnectionReconnectNeeded(connection) && (
                <Dropdown.ActionItem
                  startIcon={<IconRefresh />}
                  onClick={() =>
                    startAppConnection({
                      applicationId,
                      connectionProviderName,
                      connectionProviderType,
                      reconnectingConnectedAccountId: connection.id,
                      redirectLocation: reconnectRedirectLocation,
                    })
                  }
                >{t`Reconnect`}</Dropdown.ActionItem>
              )}
            <Dropdown.ActionItem
              color="danger"
              startIcon={<IconTrash />}
              onClick={() => openDialog(removeDialogId)}
            >{t`Remove`}</Dropdown.ActionItem>
          </Dropdown.Section>
        </DropdownContent>
      </DropdownRoot>
      <SettingsAppPreferencesRemoveConnectionDialog
        dialogId={removeDialogId}
        connectedAccountId={connection.id}
        connectionLabel={
          <SettingsConnectedAccountName
            connectedAccount={connection}
            connectionProviderLogoUrl={connectionProviderLogoUrl}
          />
        }
      />
    </>
  );
};
