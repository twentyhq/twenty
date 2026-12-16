import { isNonEmptyString } from '@sniptt/guards';
import { useEffect, useState } from 'react';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { isDefined } from 'twenty-sdk/utils';

import { SLACK_ROSTER_MATCH_RUN_OUTCOME_KV_KEY } from 'src/logic-functions/constants/slack-roster-match-run-outcome-kv-key';
import { asRecord } from 'src/logic-functions/utils/as-record.util';
import { findPreferredSlackConnection } from 'src/logic-functions/utils/find-preferred-slack-connection';
import { getSlackConnectedAccountTeamKvKey } from 'src/logic-functions/utils/get-slack-connected-account-team-kv-key';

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

const readAppKeyValue = async (key: string): Promise<unknown> => {
  const { appKeyValue } = await new MetadataApiClient().query({
    appKeyValue: { __args: { key }, value: true },
  });

  return appKeyValue?.value;
};

const fetchSlackConnectionStatus = async (): Promise<SlackConnectionStatus> => {
  try {
    const [{ appConnections }, rosterMatchRunOutcome] = await Promise.all([
      new MetadataApiClient().query({
        appConnections: {
          __args: { filter: { providerName: 'slack' } },
          id: true,
          scope: true,
          authFailedAt: true,
        },
      }),
      readAppKeyValue(SLACK_ROSTER_MATCH_RUN_OUTCOME_KV_KEY),
    ]);

    const connection = findPreferredSlackConnection(appConnections);

    if (!isDefined(connection)) {
      return DISCONNECTED_SLACK_CONNECTION_STATUS;
    }

    const installedSlackTeamId = await readAppKeyValue(
      getSlackConnectedAccountTeamKvKey(connection.id),
    );

    return {
      isSlackConnected: true,
      isConnectionBroken: isNonEmptyString(connection.authFailedAt),
      installedSlackTeamId: isNonEmptyString(installedSlackTeamId)
        ? installedSlackTeamId
        : undefined,
      hasRosterMatchFailed:
        asRecord(rosterMatchRunOutcome)?.isSuccessful === false,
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
