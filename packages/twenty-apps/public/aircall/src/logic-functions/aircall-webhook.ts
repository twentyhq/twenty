import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  RetryableLogicFunctionError,
  type RoutePayload,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/aircall-webhook.constant';
import { AIRCALL_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';
import { isSameSecret } from 'src/logic-functions/utils/is-same-secret.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type AircallWebhookResult =
  | { success: true; skipped: true; event: string }
  | { success: false; error: string };

const refuseDelivery = ({
  connectedAccountId,
  error,
}: {
  connectedAccountId: string | undefined;
  error: string;
}): AircallWebhookResult => {
  console.warn(
    `[aircall] Refused a delivery for Aircall connection ${connectedAccountId}: ${error}`,
  );

  return { success: false, error };
};

export const aircallWebhookHandler = async ({
  queryStringParameters,
  body,
}: Pick<
  RoutePayload<unknown>,
  'queryStringParameters' | 'body'
>): Promise<AircallWebhookResult> => {
  const connectedAccountId =
    queryStringParameters[AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER];

  if (
    !isNonEmptyString(connectedAccountId) ||
    !isJsonRecord(body) ||
    !isNonEmptyString(body.token) ||
    !isNonEmptyString(body.event)
  ) {
    return refuseDelivery({
      connectedAccountId,
      error: 'Invalid Aircall webhook event',
    });
  }

  // Aircall already got its answer from the resolver, so only a retry by Twenty can still handle the event
  const registration = await new AircallWebhookRegistrationService(
    connectedAccountId,
  )
    .findRegistrationOrThrow()
    .catch((error: unknown) => {
      throw new RetryableLogicFunctionError(
        `[aircall] Could not read the webhook token: ${toErrorMessage(error)}`,
      );
    });

  if (
    !isDefined(registration) ||
    !isSameSecret({ received: body.token, expected: registration.token })
  ) {
    return refuseDelivery({
      connectedAccountId,
      error: 'Invalid Aircall webhook token',
    });
  }

  return { success: true, skipped: true, event: body.event };
};

export default defineLogicFunction({
  universalIdentifier: AIRCALL_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-webhook',
  description:
    'Checks that a webhook delivery comes from Aircall. It does not save calls yet.',
  timeoutSeconds: 20,
  handler: aircallWebhookHandler,
});
