import { isNonEmptyString } from '@sniptt/guards';
import { useEffect, useState } from 'react';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { RestApiClient } from 'twenty-client-sdk/rest';
import { isDefined } from 'twenty-sdk/utils';

import { SLACK_CONNECTION_DETAILS_ROUTE_PATH } from 'src/constants/slack-connection-details-route-path.constant';
import { type SlackConnectionDetails } from 'src/logic-functions/types/slack-connection-details.type';
import { findPreferredSlackConnection } from 'src/logic-functions/utils/find-preferred-slack-connection';

type SlackConnectionStatus = {
  isSlackConnected: boolean;
  isConnectionBroken: boolean;
  installedSlackTeamId: string | undefined;
  hasRosterMatchFailed: boolean;
  hasConnectionStatusFailed: boolean;
};

type SlackConnectionStatusState = SlackConnectionStatus & {
  isConnectionStatusLoading: boolean;
};

const DISCONNECTED_SLACK_CONNECTION_STATUS: SlackConnectionStatus = {
  isSlackConnected: false,
  isConnectionBroken: false,
  installedSlackTeamId: undefined,
  hasRosterMatchFailed: false,
  hasConnectionStatusFailed: false,
};

const fetchSlackConnectionStatus = async (): Promise<SlackConnectionStatus> => {
  try {
    const { appConnections } = await new MetadataApiClient().query({
      appConnections: {
        __args: { filter: { providerName: 'slack' } },
        id: true,
        scope: true,
        authFailedAt: true,
      },
    });

    const connection = findPreferredSlackConnection(appConnections);

    if (!isDefined(connection)) {
      return DISCONNECTED_SLACK_CONNECTION_STATUS;
    }

    const { installedSlackTeamId, hasRosterMatchFailed } =
      await new RestApiClient().post<SlackConnectionDetails>(
        `/s${SLACK_CONNECTION_DETAILS_ROUTE_PATH}`,
        { connectedAccountId: connection.id },
      );

    return {
      isSlackConnected: true,
      isConnectionBroken: isNonEmptyString(connection.authFailedAt),
      installedSlackTeamId,
      hasRosterMatchFailed,
      hasConnectionStatusFailed: false,
    };
  } catch {
    return {
      ...DISCONNECTED_SLACK_CONNECTION_STATUS,
      hasConnectionStatusFailed: true,
    };
  }
};

export const useSlackConnectionStatus = (): SlackConnectionStatusState => {
  const [state, setState] = useState<SlackConnectionStatusState>({
    ...DISCONNECTED_SLACK_CONNECTION_STATUS,
    isConnectionStatusLoading: true,
  });

  useEffect(() => {
    let cancelled = false;

    const fetchConnectionStatus = async () => {
      const connectionStatus = await fetchSlackConnectionStatus();

      if (!cancelled) {
        setState({ ...connectionStatus, isConnectionStatusLoading: false });
      }
    };

    fetchConnectionStatus();

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
};
