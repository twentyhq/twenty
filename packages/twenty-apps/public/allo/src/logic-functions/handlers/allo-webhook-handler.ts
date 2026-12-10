import { isNonEmptyString } from '@sniptt/guards';
import { type RoutePayload } from 'twenty-sdk/define';
import { kv, Response } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/allo-webhook-route.constant';
import {
  AlloCallSyncService,
  type AlloCallSyncResult,
} from 'src/logic-functions/services/allo-call-sync.service';
import { getAlloWebhookRegistrationKey } from 'src/logic-functions/utils/get-allo-webhook-registration-key.util';
import { parseAlloWebhookEvent } from 'src/logic-functions/utils/parse-allo-webhook-event.util';
import { parseAlloWebhookRegistration } from 'src/logic-functions/utils/parse-allo-webhook-registration.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';
import { verifyStandardWebhookSignature } from 'src/logic-functions/utils/verify-standard-webhook-signature.util';

type AlloWebhookResult =
  | ({ success: true; callId: string } & AlloCallSyncResult)
  | { success: true; skipped: true; topic: string }
  | Response;

const handleAlloDeliveryOrThrow = async (
  routePayload: RoutePayload<unknown>,
): Promise<AlloWebhookResult> => {
  const connectedAccountId =
    routePayload.queryStringParameters?.[
      ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER
    ];
  const registration = isNonEmptyString(connectedAccountId)
    ? parseAlloWebhookRegistration(
        await kv.get(getAlloWebhookRegistrationKey(connectedAccountId)),
      )
    : null;

  if (!isNonEmptyString(connectedAccountId) || !isDefined(registration)) {
    return new Response(
      { error: 'Unknown or removed Allo connection' },
      { status: 410 },
    );
  }

  const { rawBody, headers } = routePayload;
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
      receivedAt: Date.now(),
    })
  ) {
    return new Response(
      { error: 'Invalid Allo webhook signature' },
      { status: 401 },
    );
  }

  const event = parseAlloWebhookEvent(rawBody);

  if (!isDefined(event)) {
    return new Response(
      { error: 'Invalid Allo webhook event' },
      { status: 400 },
    );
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

// Allo retries every non-2xx answer and disables the webhook after 5 days of them
export const alloWebhookHandler = async (
  routePayload: RoutePayload<unknown>,
): Promise<AlloWebhookResult> => {
  try {
    return await handleAlloDeliveryOrThrow(routePayload);
  } catch (error) {
    console.error(
      `[allo] Could not handle an Allo delivery: ${toErrorMessage(error)}`,
    );

    // A thrown error would echo its message to the caller, so answer a fixed 503
    return new Response(
      { error: 'Could not save the Allo call, try again later' },
      { status: 503 },
    );
  }
};
