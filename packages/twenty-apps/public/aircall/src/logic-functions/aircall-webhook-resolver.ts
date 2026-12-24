import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  kv,
  Response,
  type RoutePayload,
  type ServerRouteResolverResult,
} from 'twenty-sdk/logic-function';

import { AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/aircall-webhook.constant';
import {
  AIRCALL_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  AIRCALL_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { getAircallConnectionClaimKey } from 'src/logic-functions/utils/get-aircall-connection-claim-key.util';

// The webhook token lives in the workspace of the connection, so the target checks it
export const aircallWebhookResolverHandler = async ({
  queryStringParameters,
}: Pick<
  RoutePayload,
  'queryStringParameters'
>): Promise<ServerRouteResolverResult> => {
  const connectedAccountId =
    queryStringParameters[AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER];
  const workspaceId = isNonEmptyString(connectedAccountId)
    ? await kv.get<string>(getAircallConnectionClaimKey(connectedAccountId), {
        scope: 'SERVER',
      })
    : null;

  if (!isNonEmptyString(workspaceId)) {
    return new Response(
      { error: 'Unknown or removed Aircall connection' },
      { status: 410 },
    );
  }

  return {
    workspaceId,
    targetLogicFunctionUniversalIdentifier:
      AIRCALL_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  };
};

export default defineLogicFunction({
  universalIdentifier:
    AIRCALL_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-webhook-resolver',
  description:
    'Routes an Aircall webhook delivery to the workspace of the connection named in its address.',
  timeoutSeconds: 5,
  handler: aircallWebhookResolverHandler,
  serverRouteTriggerSettings: { httpMethods: ['POST'] },
});
