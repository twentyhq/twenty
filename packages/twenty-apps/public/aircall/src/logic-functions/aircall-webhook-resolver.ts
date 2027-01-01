import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  kv,
  Response,
  type RoutePayload,
  type ServerRouteResolverResult,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  AIRCALL_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  AIRCALL_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { getAircallConnectionClaimKey } from 'src/logic-functions/utils/get-aircall-connection-claim-key.util';
import { parseAircallWebhookSetup } from 'src/logic-functions/utils/parse-aircall-webhook-setup.util';

// The webhook token lives in the workspace of the connection, so the target checks it
export const aircallWebhookResolverHandler = async ({
  queryStringParameters,
}: Pick<
  RoutePayload,
  'queryStringParameters'
>): Promise<ServerRouteResolverResult> => {
  const setup = parseAircallWebhookSetup(queryStringParameters);
  const workspaceId = isDefined(setup)
    ? await kv.get<string>(getAircallConnectionClaimKey(setup), {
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
