import { defineLogicFunction } from 'twenty-sdk/define';

import { SLACK_CONNECTION_DETAILS_ROUTE_PATH } from 'src/constants/slack-connection-details-route-path.constant';
import { SLACK_CONNECTION_DETAILS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { slackConnectionDetailsHandler } from 'src/logic-functions/handlers/slack-connection-details-handler';

export default defineLogicFunction({
  universalIdentifier: SLACK_CONNECTION_DETAILS_UNIVERSAL_IDENTIFIER,
  name: 'slack-connection-details',
  description:
    'Returns the Slack team installed for a connection and whether the last roster match failed, for the Slack settings page.',
  timeoutSeconds: 30,
  httpRouteTriggerSettings: {
    path: SLACK_CONNECTION_DETAILS_ROUTE_PATH,
    httpMethod: 'POST',
    isAuthRequired: true,
  },
  handler: slackConnectionDetailsHandler,
});
