import {
  type ConnectionCheckBanner,
  getConnectionCheckBanner,
} from '@/settings/applications/utils/getConnectionCheckBanner';
import { plural, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';
import {
  ApplicationHealthStatus,
  type ApplicationHealthCheckResultFieldsFragment,
} from '~/generated-metadata/graphql';
import { formatDisplayList } from '~/utils/format/formatDisplayList';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export type ConnectionCheckWithConnectionName = {
  connectionName: string;
  result: ApplicationHealthCheckResultFieldsFragment;
};

export const getProviderConnectionCheckBanner = ({
  providerDisplayName,
  connectionChecks,
}: {
  providerDisplayName: string;
  connectionChecks: ConnectionCheckWithConnectionName[];
}): ConnectionCheckBanner | undefined => {
  const failingConnections = connectionChecks.flatMap(
    ({ connectionName, result }) => {
      const banner = getConnectionCheckBanner(result);

      return isDefined(banner) ? [{ connectionName, banner }] : [];
    },
  );

  const [firstFailingConnection] = failingConnections;

  if (!isDefined(firstFailingConnection)) {
    return undefined;
  }

  if (failingConnections.length === 1) {
    const { connectionName, banner } = firstFailingConnection;
    const { title } = banner;

    return { ...banner, title: t`${connectionName}: ${title}` };
  }

  const failingConnectionCount = failingConnections.length;
  const sharedAction = firstFailingConnection.banner.action;
  const isActionShared =
    isDefined(sharedAction) &&
    failingConnections.every(({ banner }) =>
      isDeeplyEqual(banner.action, sharedAction),
    );

  const worstStatus =
    [ApplicationHealthStatus.ERROR, ApplicationHealthStatus.WARNING].find(
      (status) =>
        failingConnections.some(({ banner }) => banner.status === status),
    ) ?? firstFailingConnection.banner.status;

  return {
    status: worstStatus,
    title: plural(failingConnectionCount, {
      one: `${failingConnectionCount} ${providerDisplayName} connection needs action`,
      other: `${failingConnectionCount} ${providerDisplayName} connections need action`,
    }),
    description: formatDisplayList(
      failingConnections.map(({ connectionName }) => connectionName),
    ),
    ...(isActionShared ? { action: sharedAction } : {}),
  };
};
