import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { SLACK_ROSTER_MATCH_RUN_OUTCOME_KV_KEY } from 'src/logic-functions/constants/slack-roster-match-run-outcome-kv-key';
import { type SlackConnectionDetails } from 'src/logic-functions/types/slack-connection-details.type';
import { type SlackRouteBody } from 'src/logic-functions/types/slack-route-body.type';
import { asRecord } from 'src/logic-functions/utils/as-record.util';
import { getSlackConnectedAccountTeamKvKey } from 'src/logic-functions/utils/get-slack-connected-account-team-kv-key';
import { readOptionalString } from 'src/logic-functions/utils/read-optional-string.util';

export const slackConnectionDetailsHandler = async (
  payload: SlackRouteBody,
): Promise<SlackConnectionDetails> => {
  const connectedAccountId = readOptionalString(
    asRecord(payload.body)?.connectedAccountId,
  );

  const [installedSlackTeamId, rosterMatchRunOutcome] = await Promise.all([
    isNonEmptyString(connectedAccountId)
      ? kv.get(getSlackConnectedAccountTeamKvKey(connectedAccountId))
      : undefined,
    kv.get(SLACK_ROSTER_MATCH_RUN_OUTCOME_KV_KEY),
  ]);

  return {
    installedSlackTeamId: readOptionalString(installedSlackTeamId),
    hasRosterMatchFailed:
      asRecord(rosterMatchRunOutcome)?.isSuccessful === false,
  };
};
