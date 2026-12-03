import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { SettingsApplicationConnectionCheckBanner } from '@/settings/applications/components/SettingsApplicationConnectionCheckBanner';
import { getApplicationConnectionName } from '@/settings/applications/utils/getApplicationConnectionName';
import { getProviderConnectionCheckBanner } from '@/settings/applications/utils/getProviderConnectionCheckBanner';
import { useQuery } from '@apollo/client/react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { ConnectionChecksDocument } from '~/generated-metadata/graphql';

type SettingsApplicationConnectionChecksProps = {
  connectionProvider: {
    id: string;
    displayName: string;
    hasConnectionCheck: boolean;
  };
  connections: Pick<
    ConnectedAccount,
    'id' | 'name' | 'handle' | 'authFailedAt' | 'archivedAt'
  >[];
};

export const SettingsApplicationConnectionChecks = ({
  connectionProvider,
  connections,
}: SettingsApplicationConnectionChecksProps) => {
  const checkableConnections = connections.filter(
    (connection) =>
      !isDefined(connection.authFailedAt) && !isDefined(connection.archivedAt),
  );

  const shouldRunConnectionChecks =
    connectionProvider.hasConnectionCheck &&
    isNonEmptyArray(checkableConnections);

  const { data, previousData, refetch } = useQuery(ConnectionChecksDocument, {
    variables: { connectionProviderId: connectionProvider.id },
    skip: !shouldRunConnectionChecks,
  });

  if (!shouldRunConnectionChecks) {
    return null;
  }

  const connectionById = new Map(
    checkableConnections.map((connection) => [connection.id, connection]),
  );

  const connectionChecks = (
    (data ?? previousData)?.connectionChecks ?? []
  ).flatMap(({ connectedAccountId, result }) => {
    const connection = connectionById.get(connectedAccountId);

    if (!isDefined(connection)) {
      return [];
    }

    return [
      {
        connectionName: getApplicationConnectionName(connection),
        result,
      },
    ];
  });

  const connectionCheckBanner = getProviderConnectionCheckBanner({
    providerDisplayName: connectionProvider.displayName,
    connectionChecks,
  });

  if (!isDefined(connectionCheckBanner)) {
    return null;
  }

  return (
    <SettingsApplicationConnectionCheckBanner
      connectionCheckBanner={connectionCheckBanner}
      onCheckAgain={() => refetch().catch(() => undefined)}
    />
  );
};
