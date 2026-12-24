import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  RetryableLogicFunctionError,
  type RoutePayload,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  AIRCALL_CALL_CREATED_EVENT,
  AIRCALL_SUMMARY_CREATED_EVENT,
  AIRCALL_TRANSCRIPTION_CREATED_EVENT,
  AIRCALL_WEBHOOK_EVENTS,
} from 'src/constants/aircall-webhook.constant';
import { AIRCALL_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type AircallCallSyncOutcome } from 'src/logic-functions/services/aircall-call-sync.service';
import {
  AircallCallInsightsService,
  type AircallCallInsightsOutcome,
} from 'src/logic-functions/services/aircall-call-insights.service';
import {
  AircallCallerCardService,
  type AircallCallerCardOutcome,
} from 'src/logic-functions/services/aircall-caller-card.service';
import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';
import { AircallApiError } from 'src/logic-functions/types/aircall-api-error';
import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';
import { isPersonCreationAllowed } from 'src/logic-functions/utils/is-person-creation-allowed.util';
import { isSameSecret } from 'src/logic-functions/utils/is-same-secret.util';
import { parseAircallCall } from 'src/logic-functions/utils/parse-aircall-call.util';
import { parseAircallWebhookSetup } from 'src/logic-functions/utils/parse-aircall-webhook-setup.util';
import { parseNumericValue } from 'src/logic-functions/utils/parse-numeric-value.util';
import { saveAircallCallAndQueueAudioOrThrow } from 'src/logic-functions/utils/save-aircall-call-and-queue-audio-or-throw.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type AircallWebhookResult =
  | {
      success: true;
      callId: string;
      outcome:
        | AircallCallSyncOutcome
        | AircallCallInsightsOutcome
        | AircallCallerCardOutcome;
    }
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

const saveInsightOrThrow = async ({
  event,
  data,
  connectedAccountId,
}: {
  event: string;
  data: unknown;
  connectedAccountId: string;
}): Promise<AircallWebhookResult> => {
  const parsedCallId = isJsonRecord(data)
    ? parseNumericValue(data.call_id)
    : null;

  if (!Number.isSafeInteger(parsedCallId)) {
    return refuseDelivery({
      connectedAccountId,
      error: `Invalid Aircall ${event} event`,
    });
  }

  const callId = String(parsedCallId);
  const insightsService = new AircallCallInsightsService(connectedAccountId);

  try {
    const outcome =
      event === AIRCALL_SUMMARY_CREATED_EVENT
        ? await insightsService.saveSummaryOrThrow(callId)
        : await insightsService.saveTranscriptOrThrow(callId);

    return { success: true, callId, outcome };
  } catch (error) {
    throw new RetryableLogicFunctionError(
      `[aircall] Could not handle ${event} of Aircall call ${callId}: ${toErrorMessage(error)}`,
    );
  }
};

const sendCallerCardOrThrow = async ({
  call,
  registrationService,
}: {
  call: Pick<AircallCall, 'id' | 'externalNumber'>;
  registrationService: Pick<
    AircallWebhookRegistrationService,
    'getAircallApiServiceOrThrow'
  >;
}): Promise<AircallWebhookResult> => {
  try {
    const outcome = await new AircallCallerCardService(
      await registrationService.getAircallApiServiceOrThrow(),
    ).sendCardOrThrow(call);

    return { success: true, callId: call.id, outcome };
  } catch (error) {
    const message = `[aircall] Could not send the caller card of Aircall call ${call.id}: ${toErrorMessage(error)}`;

    // Aircall stacks cards, so sending again after an unclear answer could show the card twice
    if (error instanceof AircallApiError) {
      console.warn(message);

      return { success: false, error: message };
    }

    throw new RetryableLogicFunctionError(message);
  }
};

export const aircallWebhookHandler = async ({
  queryStringParameters,
  body,
}: Pick<
  RoutePayload<unknown>,
  'queryStringParameters' | 'body'
>): Promise<AircallWebhookResult> => {
  const setup = parseAircallWebhookSetup(queryStringParameters);

  if (
    !isDefined(setup) ||
    !isJsonRecord(body) ||
    !isNonEmptyString(body.token) ||
    !isNonEmptyString(body.event)
  ) {
    return refuseDelivery({
      connectedAccountId: setup?.connectedAccountId,
      error: 'Invalid Aircall webhook event',
    });
  }

  const { connectedAccountId, setupId } = setup;
  const registrationService = new AircallWebhookRegistrationService(
    connectedAccountId,
  );

  // Aircall already got its answer from the resolver, so only a retry by Twenty can still handle the event
  const [registration, isConnected] = await Promise.all([
    registrationService.findRegistrationOrThrow(setupId),
    registrationService.isConnectedOrThrow(),
  ]).catch((error: unknown) => {
    throw new RetryableLogicFunctionError(
      `[aircall] Could not check the delivery: ${toErrorMessage(error)}`,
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

  if (!isConnected) {
    // A setup can finish just before Twenty clears the key; without the key, its webhook stays in Aircall and gets 410
    await registrationService.revokeOrThrow(setupId).catch((error: unknown) => {
      console.warn(
        `[aircall] Could not fully revoke Aircall connection ${connectedAccountId}: ${toErrorMessage(error)}`,
      );
    });

    return refuseDelivery({
      connectedAccountId,
      error: 'Aircall connection was disconnected',
    });
  }

  if (!AIRCALL_WEBHOOK_EVENTS.includes(body.event)) {
    return { success: true, skipped: true, event: body.event };
  }

  if (
    body.event === AIRCALL_TRANSCRIPTION_CREATED_EVENT ||
    body.event === AIRCALL_SUMMARY_CREATED_EVENT
  ) {
    return saveInsightOrThrow({
      event: body.event,
      data: body.data,
      connectedAccountId,
    });
  }

  const call = parseAircallCall(body.data);

  if (!isDefined(call)) {
    return refuseDelivery({
      connectedAccountId,
      error: 'Invalid Aircall call',
    });
  }

  if (body.event === AIRCALL_CALL_CREATED_EVENT) {
    return sendCallerCardOrThrow({ call, registrationService });
  }

  const outcome = await saveAircallCallAndQueueAudioOrThrow({
    call,
    connectedAccountId,
    shouldUpdateExistingCall: true,
    canCreatePerson: isPersonCreationAllowed(call.direction),
    // The fixed job id keeps repeated events from importing the same audio at once
    audioJobId: `aircall-recording-${call.id}`,
  }).catch((error: unknown) => {
    throw new RetryableLogicFunctionError(
      `[aircall] Could not save Aircall call ${call.id}: ${toErrorMessage(error)}`,
    );
  });

  return { success: true, callId: call.id, outcome };
};

export default defineLogicFunction({
  universalIdentifier: AIRCALL_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-webhook',
  description:
    'Checks that a webhook delivery comes from Aircall, then shows who is on a starting call in Aircall, or saves a finished call, its transcript or its summary in Twenty.',
  timeoutSeconds: 20,
  handler: aircallWebhookHandler,
});
