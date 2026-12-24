import { isNonEmptyString } from '@sniptt/guards';
import {
  kv,
  Response,
  type RoutePayload,
  type ServerRouteResolverResult,
} from 'twenty-sdk/logic-function';

import { AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/aircall-webhook-connection-query-parameter.constant';
import { AIRCALL_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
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
