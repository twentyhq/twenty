import { isNonEmptyString } from '@sniptt/guards';
import { type RoutePayload } from 'twenty-sdk/define';
import {
  kv,
  Response,
  type ServerRouteResolverResult,
} from 'twenty-sdk/logic-function';

import { ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/allo-webhook-connection-query-parameter.constant';
import { ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type AlloWebhookDelivery } from 'src/logic-functions/types/allo-webhook-delivery.type';
import { getAlloConnectionClaimKey } from 'src/logic-functions/utils/get-allo-connection-claim-key.util';

// The signing secret lives in the workspace of the connection, so the target checks the signature
export const alloWebhookResolverHandler = async (
  routePayload: RoutePayload<unknown>,
): Promise<ServerRouteResolverResult> => {
  const connectedAccountId =
    routePayload.queryStringParameters?.[
      ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER
    ];
  const workspaceId = isNonEmptyString(connectedAccountId)
    ? await kv.get<string>(getAlloConnectionClaimKey(connectedAccountId), {
        scope: 'SERVER',
      })
    : null;

  if (!isNonEmptyString(workspaceId)) {
    return new Response(
      { error: 'Unknown or removed Allo connection' },
      { status: 410 },
    );
  }

  const delivery: AlloWebhookDelivery = {
    ...routePayload,
    receivedAt: Date.now(),
  };

  return {
    workspaceId,
    targetLogicFunctionUniversalIdentifier:
      ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    payload: delivery,
  };
};
