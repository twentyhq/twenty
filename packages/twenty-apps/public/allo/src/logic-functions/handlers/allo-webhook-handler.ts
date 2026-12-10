import { isNonEmptyString } from '@sniptt/guards';
import { type RoutePayload } from 'twenty-sdk/define';
import { Response } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/allo-webhook-connection-query-parameter.constant';
import { ALLO_SYNC_CALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type AlloSyncCallPayload } from 'src/logic-functions/types/allo-sync-call-payload.type';
import { type EnqueueJobs } from 'src/logic-functions/types/enqueue-jobs.type';
import { type KeyValueStore } from 'src/logic-functions/types/key-value-store.type';
import { getAlloWebhookRegistrationKey } from 'src/logic-functions/utils/get-allo-webhook-registration-key.util';
import { parseAlloWebhookEvent } from 'src/logic-functions/utils/parse-allo-webhook-event.util';
import { parseAlloWebhookRegistration } from 'src/logic-functions/utils/parse-allo-webhook-registration.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';
import { verifyStandardWebhookSignature } from 'src/logic-functions/utils/verify-standard-webhook-signature.util';

export type AlloWebhookResult =
  | { success: true; queued: true; callId: string }
  | { success: true; skipped: true; topic: string }
  | Response;

// Allo retries every non-2xx answer and disables the webhook after 5 days of them
export const alloWebhookHandler = async ({
  routePayload,
  receivedAt,
  keyValueStore,
  enqueueJobs,
}: {
  routePayload: Pick<
    RoutePayload<unknown>,
    'rawBody' | 'headers' | 'queryStringParameters'
  >;
  receivedAt: number;
  keyValueStore: Pick<KeyValueStore, 'get'>;
  enqueueJobs: EnqueueJobs;
}): Promise<AlloWebhookResult> => {
  const connectedAccountId =
    routePayload.queryStringParameters?.[
      ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER
    ];
  const registration = isNonEmptyString(connectedAccountId)
    ? parseAlloWebhookRegistration(
        await keyValueStore.get(
          getAlloWebhookRegistrationKey(connectedAccountId),
        ),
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
      receivedAt,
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

  const syncCallPayload: AlloSyncCallPayload = {
    connectedAccountId,
    call,
    delayedAttemptCount: 0,
  };
  const isQueued = await enqueueJobs({
    logicFunctionUniversalIdentifier:
      ALLO_SYNC_CALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    jobs: [{ payload: syncCallPayload }],
  }).then(
    () => true,
    (error: unknown) => {
      console.error(
        `[allo] Could not queue Allo call ${call.id} of Allo connection ${connectedAccountId}: ${toErrorMessage(error)}`,
      );

      return false;
    },
  );

  if (!isQueued) {
    return new Response(
      { error: 'Could not queue the Allo call, try again later' },
      { status: 503 },
    );
  }

  return { success: true, queued: true, callId: call.id };
};
