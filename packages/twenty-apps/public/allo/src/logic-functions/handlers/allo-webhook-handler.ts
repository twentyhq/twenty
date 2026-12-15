import { isNonEmptyString } from '@sniptt/guards';
import { kv, RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/allo-webhook-connection-query-parameter.constant';
import {
  AlloCallSyncService,
  type AlloCallSyncResult,
} from 'src/logic-functions/services/allo-call-sync.service';
import {
  AlloCallRecordingSyncService,
  type AlloCallRecordingSyncResult,
} from 'src/logic-functions/services/allo-call-recording-sync.service';
import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { type AlloCallAnsweredEvent } from 'src/logic-functions/types/allo-call-answered-event.type';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import { type AlloWebhookDelivery } from 'src/logic-functions/types/allo-webhook-delivery.type';
import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';
import { getAlloCallAnswerKey } from 'src/logic-functions/utils/get-allo-call-answer-key.util';
import {
  parseAlloWebhookEvent,
  type ParsedAlloWebhookEvent,
} from 'src/logic-functions/utils/parse-allo-webhook-event.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';
import { verifyStandardWebhookSignature } from 'src/logic-functions/utils/verify-standard-webhook-signature.util';

type AlloWebhookResult =
  | ({ success: true; callId: string } & AlloCallSyncResult &
      AlloCallRecordingSyncResult)
  | { success: true; answerOutcome: 'STORED' }
  | { success: true; skipped: true; topic: string }
  | { success: false; error: string };

const toIsoDateOrNull = (value: string | null): string | null => {
  const time = isNonEmptyString(value) ? Date.parse(value) : Number.NaN;

  return Number.isNaN(time) ? null : new Date(time).toISOString();
};

const findCallAnswerKey = (
  call: Pick<
    AlloCallCompletedEvent,
    'type' | 'fromNumber' | 'toNumber' | 'startDate'
  >,
): string | null => {
  const startedAt = toIsoDateOrNull(call.startDate);

  if (!isDefined(startedAt)) {
    return null;
  }

  return getAlloCallAnswerKey({
    direction: call.type,
    fromNumber: call.fromNumber,
    toNumber: call.toNumber,
    startedAt,
  });
};

const syncRecordingOrThrow = async ({
  call,
  callSyncResult,
  registrationService,
}: {
  call: AlloCallCompletedEvent;
  callSyncResult: Pick<AlloCallSyncResult, 'outcome'>;
  registrationService: Pick<
    AlloWebhookRegistrationService,
    'getAlloApiServiceOrThrow'
  >;
}): Promise<AlloCallRecordingSyncResult> => {
  if (callSyncResult.outcome === 'SKIPPED_DELETED') {
    return { recordingOutcome: 'SKIPPED_DELETED', hasAudio: false };
  }

  return new AlloCallRecordingSyncService().syncRecordingOrThrow({
    call,
    callId: computeAlloRecordId(`call:${call.id}`),
    summary: call.summary,
    findRecordingDownloadUrlOrThrow: async () =>
      (
        await registrationService.getAlloApiServiceOrThrow()
      ).findRecordingDownloadUrlOrThrow(call.id),
  });
};

const syncCompletedCallOrThrow = async ({
  call,
  registrationService,
}: {
  call: AlloCallCompletedEvent;
  registrationService: AlloWebhookRegistrationService;
}): Promise<AlloWebhookResult> => {
  const answerKey = findCallAnswerKey(call);
  const answeredAt = isDefined(answerKey)
    ? await kv.get<string>(answerKey)
    : null;
  const callSyncResult = await new AlloCallSyncService().syncCallOrThrow({
    call,
    answeredAt: answeredAt ?? undefined,
  });

  if (isDefined(answerKey) && isNonEmptyString(answeredAt)) {
    await kv.delete(answerKey);
  }

  const recordingSyncResult = await syncRecordingOrThrow({
    call,
    callSyncResult,
    registrationService,
  });

  return {
    success: true,
    callId: call.id,
    ...callSyncResult,
    ...recordingSyncResult,
  };
};

const syncAnswerOrThrow = async (
  answer: AlloCallAnsweredEvent,
): Promise<AlloWebhookResult | null> => {
  const startedAt = toIsoDateOrNull(answer.startedAt);
  const answeredAt = toIsoDateOrNull(answer.answeredAt);

  if (!isDefined(startedAt) || !isDefined(answeredAt)) {
    return null;
  }

  await kv.set(
    getAlloCallAnswerKey({
      direction: answer.direction,
      fromNumber: answer.fromNumber,
      toNumber: answer.toNumber,
      startedAt,
    }),
    answeredAt,
  );

  return { success: true, answerOutcome: 'STORED' };
};

const syncEventOrThrow = async ({
  event,
  registrationService,
}: {
  event: ParsedAlloWebhookEvent;
  registrationService: AlloWebhookRegistrationService;
}): Promise<AlloWebhookResult | null> => {
  if ('call' in event) {
    return syncCompletedCallOrThrow({ call: event.call, registrationService });
  }

  if ('answer' in event) {
    return syncAnswerOrThrow(event.answer);
  }

  return { success: true, skipped: true, topic: event.topic };
};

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
  const registrationService = isNonEmptyString(connectedAccountId)
    ? new AlloWebhookRegistrationService(connectedAccountId)
    : null;
  const registration = isDefined(registrationService)
    ? await registrationService.findRegistrationOrThrow()
    : null;

  if (!isDefined(registrationService) || !isDefined(registration)) {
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

  const syncResult = await syncEventOrThrow({
    event,
    registrationService,
  }).catch((error: unknown) => {
    throw new AlloSyncError({
      message: `handling Allo ${event.topic}${'call' in event ? ` for call ${event.call.id}` : ''} of Allo connection ${connectedAccountId} failed: ${toErrorMessage(error)}`,
    });
  });

  return (
    syncResult ??
    refuseDelivery({ delivery, error: 'Invalid Allo webhook event' })
  );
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
