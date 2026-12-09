import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';
import { type RoutePayload } from 'twenty-sdk/define';
import { Response } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { parseAlloWebhookEvent } from 'src/logic-functions/utils/parse-allo-webhook-event.util';
import { syncAlloCallOrThrow } from 'src/logic-functions/utils/sync-allo-call-or-throw.util';
import { verifyStandardWebhookSignature } from 'src/logic-functions/utils/verify-standard-webhook-signature.util';

export const alloWebhookHandler = async ({
  routePayload,
  receivedAt,
  signingSecret,
  applicationId,
  coreApiClient,
}: {
  routePayload: Pick<RoutePayload<unknown>, 'rawBody' | 'headers'>;
  receivedAt: number;
  signingSecret: string | undefined;
  applicationId: string | undefined;
  coreApiClient: Pick<CoreApiClient, 'query' | 'mutation'>;
}) => {
  // 503 makes Allo retry for about a day, so calls made before setup still arrive
  if (!isNonEmptyString(signingSecret)) {
    return new Response(
      { error: 'Allo webhook secret is not set in Twenty' },
      { status: 503 },
    );
  }

  if (!isNonEmptyString(applicationId)) {
    throw new Error(
      'APPLICATION_ID is missing from the logic function runtime',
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
      signingSecret,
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

  if (!isDefined(event.call)) {
    return { skipped: true, topic: event.topic };
  }

  const result = await syncAlloCallOrThrow({
    coreApiClient,
    call: event.call,
    applicationId,
  });

  return { success: true, ...result };
};
