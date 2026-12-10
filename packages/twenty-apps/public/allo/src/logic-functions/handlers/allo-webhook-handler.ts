import { isNonEmptyString } from '@sniptt/guards';
import { kv, RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/allo-webhook-connection-query-parameter.constant';
import {
  AlloCallSyncService,
  type AlloCallSyncResult,
} from 'src/logic-functions/services/allo-call-sync.service';
import { type AlloWebhookDelivery } from 'src/logic-functions/types/allo-webhook-delivery.type';
import { getAlloWebhookRegistrationKey } from 'src/logic-functions/utils/get-allo-webhook-registration-key.util';
import { parseAlloWebhookEvent } from 'src/logic-functions/utils/parse-allo-webhook-event.util';
import { parseAlloWebhookRegistration } from 'src/logic-functions/utils/parse-allo-webhook-registration.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';
import { verifyStandardWebhookSignature } from 'src/logic-functions/utils/verify-standard-webhook-signature.util';

type AlloWebhookResult =
  | ({ success: true; callId: string } & AlloCallSyncResult)
  | { success: true; skipped: true; topic: string }
  | { success: false; error: string };

// Allo already got a 2xx from the resolver, so this log is the only trace of a refused delivery
const refuseDelivery = ({
  delivery,
  error,
}: {
  delivery: Pick<AlloWebhookDelivery, 'queryStringParameters' | 'headers'>;
  error: string;
}): AlloWebhookResult => {
  console.warn(`[allo] Refused an Allo delivery: ${error}`, {
    connectedAccountId:
      delivery.queryStringParameters?.[ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER],
    webhookId: delivery.headers['webhook-id'],
  });

  return { success: false, error };
};

const handleAlloDeliveryOrThrow = async (
  delivery: AlloWebhookDelivery,
): Promise<AlloWebhookResult> => {
  const connectedAccountId =
    delivery.queryStringParameters?.[ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER];
  const registration = isNonEmptyString(connectedAccountId)
    ? parseAlloWebhookRegistration(
        await kv.get(getAlloWebhookRegistrationKey(connectedAccountId)),
      )
    : null;

  if (!isNonEmptyString(connectedAccountId) || !isDefined(registration)) {
    return refuseDelivery({
      delivery,
      error: 'No webhook is stored for this Allo connection',
    });
  }

  const { rawBody, headers, receivedAt } = delivery;
  const webhookId = headers['webhook-id'];
  const timestamp = headers['webhook-timestamp'];
  const signature = headers['webhook-signature'];

  if (
    !isNonEmptyString(rawBody) ||
    !isNonEmptyString(webhookId) ||
    !isNonEmptyString(timestamp) ||
    !isNonEmptyString(signature) ||
    !verifyStandardWebhookSignature({
      signingSecret: registration.signingSecret,
      webhookId,
      timestamp,
      signature,
      rawBody,
      // The job may run or retry long after Allo delivered, which is when the signature was fresh
      receivedAt,
    })
  ) {
    return refuseDelivery({
      delivery,
      error: 'Invalid Allo webhook signature',
    });
  }

  const event = parseAlloWebhookEvent(rawBody);

  if (!isDefined(event)) {
    return refuseDelivery({ delivery, error: 'Invalid Allo webhook event' });
  }

  const { call, topic } = event;

  if (!isDefined(call)) {
    return { success: true, skipped: true, topic };
  }

  const syncResult = await new AlloCallSyncService()
    .syncCallOrThrow(call)
    .catch((error: unknown) => {
      throw new Error(
        `saving Allo call ${call.id} of Allo connection ${connectedAccountId} failed: ${toErrorMessage(error)}`,
      );
    });

  return { success: true, callId: call.id, ...syncResult };
};

// Allo already got its answer from the resolver, so only a retry by Twenty can still save the call
export const alloWebhookHandler = async (
  delivery: AlloWebhookDelivery,
): Promise<AlloWebhookResult> => {
  try {
    return await handleAlloDeliveryOrThrow(delivery);
  } catch (error) {
    throw new RetryableLogicFunctionError(
      `[allo] Could not handle an Allo delivery: ${toErrorMessage(error)}`,
    );
  }
};
