import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';

import { ALLO_WEBHOOK_PATH } from 'src/constants/allo-webhook-path.constant';
import { ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloWebhookHandler } from 'src/logic-functions/handlers/allo-webhook-handler';

const alloWebhookRouteHandler = (routePayload: RoutePayload<unknown>) =>
  alloWebhookHandler({
    routePayload,
    receivedAt: Date.now(),
    signingSecret: process.env.ALLO_WEBHOOK_SECRET,
    applicationId: process.env.APPLICATION_ID ?? null,
    coreApiClient: new CoreApiClient({ runAs: 'application' }),
  });

export default defineLogicFunction({
  universalIdentifier: ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-webhook',
  description:
    'Receives Allo call.completed webhooks and writes each finished call as a Call, with its two participants, filed on the people whose phone number matches.',
  timeoutSeconds: 20,
  handler: alloWebhookRouteHandler,
  httpRouteTriggerSettings: {
    path: ALLO_WEBHOOK_PATH,
    httpMethod: 'POST',
    isAuthRequired: false,
    forwardedRequestHeaders: [
      'webhook-id',
      'webhook-timestamp',
      'webhook-signature',
    ],
  },
});
