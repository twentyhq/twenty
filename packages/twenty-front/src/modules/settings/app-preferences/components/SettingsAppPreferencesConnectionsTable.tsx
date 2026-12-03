import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { SettingsAppPreferencesConnectionRowDropdownMenu } from '@/settings/app-preferences/components/SettingsAppPreferencesConnectionRowDropdownMenu';
import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { SettingsApplicationConnectionNameCell } from '@/settings/applications/components/SettingsApplicationConnectionNameCell';
import { SettingsApplicationConnectionStatus } from '@/settings/applications/components/SettingsApplicationConnectionStatus';
import { SettingsApplicationConnectionTableRows } from '@/settings/applications/components/SettingsApplicationConnectionTableRows';
import { SettingsSectionSkeletonLoader } from '@/settings/components/SettingsSectionSkeletonLoader';
import { Table } from '@/ui/layout/table/components/Table';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';

const CONNECTION_TABLE_ROW_GRID_TEMPLATE_COLUMNS = `minmax(0, 1fr) auto ${themeCssVariables.spacing[8]}`;

type SettingsAppPreferencesConnectionsTableProps = {
  applicationId: string;
  connectionProvider: Pick<
    ApplicationWithPreferences['connectionProviders'][number],
    'name' | 'type' | 'displayName' | 'logoUrl'
  >;
  connections: ConnectedAccount[];
  canStartAuthorization: boolean;
  isLoading: boolean;
  reconnectRedirectLocation: string;
};

export const SettingsAppPreferencesConnectionsTable = ({
  applicationId,
  connectionProvider,
  connections,
  canStartAuthorization,
  isLoading,
  reconnectRedirectLocation,
}: SettingsAppPreferencesConnectionsTableProps) => {
  const { t } = useLingui();

  if (isLoading) {
    return <SettingsSectionSkeletonLoader />;
  }

  return (
    <Table>
      <TableRow
        gridTemplateColumns={CONNECTION_TABLE_ROW_GRID_TEMPLATE_COLUMNS}
      >
        <TableHeader>{t`Connection`}</TableHeader>
        <TableHeader>{t`Status`}</TableHeader>
        <TableHeader />
      </TableRow>
      <SettingsApplicationConnectionTableRows>
        {connections.map((connection) => (
          <TableRow
            key={connection.id}
            gridTemplateColumns={CONNECTION_TABLE_ROW_GRID_TEMPLATE_COLUMNS}
          >
            <TableCell
              color={themeCssVariables.font.color.primary}
              minWidth="0"
              overflow="hidden"
            >
              <SettingsApplicationConnectionNameCell
                connection={connection}
                connectionProvider={connectionProvider}
              />
            </TableCell>
            <TableCell whiteSpace="nowrap">
              <SettingsApplicationConnectionStatus connection={connection} />
            </TableCell>
            <TableCell align="right">
              <SettingsAppPreferencesConnectionRowDropdownMenu
                applicationId={applicationId}
                connectionProviderName={connectionProvider.name}
                connectionProviderType={connectionProvider.type}
                connection={connection}
                canStartAuthorization={canStartAuthorization}
                reconnectRedirectLocation={reconnectRedirectLocation}
              />
            </TableCell>
          </TableRow>
        ))}
      </SettingsApplicationConnectionTableRows>
    </Table>
  );
};
