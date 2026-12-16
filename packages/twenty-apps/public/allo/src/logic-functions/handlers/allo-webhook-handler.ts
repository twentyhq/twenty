import { isArray, isNonEmptyString, isNumber } from '@sniptt/guards';
import {
  enqueueJobs,
  kv,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CALL_ANSWER_RETENTION_MILLISECONDS } from 'src/constants/allo-call-answer-retention-milliseconds.constant';
import { ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/allo-webhook-connection-query-parameter.constant';
import { ALLO_RECORDING_IMPORT_JOB_RETRY_LIMIT } from 'src/constants/allo-recording-import-job-retry-limit.constant';
import { ALLO_IMPORT_RECORDING_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  AlloCallSyncService,
  type AlloCallSyncResult,
  getAlloCallId,
} from 'src/logic-functions/services/allo-call-sync.service';
import {
  AlloCallRecordingSyncService,
  type AlloCallRecordingSyncResult,
} from 'src/logic-functions/services/allo-call-recording-sync.service';
import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { type AlloCallAnswer } from 'src/logic-functions/types/allo-call-answer.type';
import { type AlloCallAnsweredEvent } from 'src/logic-functions/types/allo-call-answered-event.type';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { type AlloSummaryUpdatedEvent } from 'src/logic-functions/types/allo-summary-updated-event.type';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import { type AlloWebhookDelivery } from 'src/logic-functions/types/allo-webhook-delivery.type';
import { findAlloCallAnswer } from 'src/logic-functions/utils/find-allo-call-answer.util';
import { getAlloCallAnswerKey } from 'src/logic-functions/utils/get-allo-call-answer-key.util';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';
import {
  parseAlloWebhookEvent,
  type ParsedAlloWebhookEvent,
} from 'src/logic-functions/utils/parse-allo-webhook-event.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';
import { verifyStandardWebhookSignature } from 'src/logic-functions/utils/verify-standard-webhook-signature.util';

type AlloWebhookResult =
  | ({
      success: true;
      callId: string;
      isAudioImportQueued: boolean;
    } & AlloCallSyncResult &
      AlloCallRecordingSyncResult)
  | { success: true; answerOutcome: 'STORED' }
  | {
      success: true;
      callId: string;
      summaryOutcome: 'UPDATED' | 'STORED' | 'SKIPPED_OLDER';
    }
  | { success: true; skipped: true; topic: string }
  | { success: false; error: string };

type StoredSummary = Pick<AlloSummaryUpdatedEvent, 'version' | 'content'>;

const getSummaryKey = (alloCallId: string) => `allo-summary:${alloCallId}`;

const findStoredSummaryOrThrow = async (
  alloCallId: string,
): Promise<StoredSummary | null> => {
  const stored: unknown = await kv.get(getSummaryKey(alloCallId));

  if (!isDefined(stored)) {
    return null;
  }

  if (
    !isJsonRecord(stored) ||
    !isNumber(stored.version) ||
    !isNonEmptyString(stored.content)
  ) {
    throw new AlloSyncError({
      message: `the stored summary of Allo call ${alloCallId} is not a { version, content } record`,
    });
  }

  return { version: stored.version, content: stored.content };
};

const toIsoDateOrNull = (value: string | null): string | null => {
  const time = isNonEmptyString(value) ? Date.parse(value) : Number.NaN;

  return Number.isNaN(time) ? null : new Date(time).toISOString();
};

const isAlloCallAnswer = (value: unknown): value is AlloCallAnswer =>
  isJsonRecord(value) &&
  isNonEmptyString(value.startedAt) &&
  isNonEmptyString(value.answeredAt);

const findAlloCallAnswersOrThrow = async (
  answerKey: string,
): Promise<AlloCallAnswer[]> => {
  const stored: unknown = await kv.get(answerKey);

  if (!isDefined(stored)) {
    return [];
  }

  if (!isArray(stored) || !stored.every(isAlloCallAnswer)) {
    throw new AlloSyncError({
      message: `the stored answers under ${answerKey} are not a list of { startedAt, answeredAt } records`,
    });
  }

  return stored;
};

const removeAlloCallAnswerOrThrow = async ({
  answerKey,
  startedAt,
}: {
  answerKey: string;
  startedAt: string;
}): Promise<void> => {
  const remainingAnswers = (await findAlloCallAnswersOrThrow(answerKey)).filter(
    (answer) => answer.startedAt !== startedAt,
  );

  if (remainingAnswers.length === 0) {
    await kv.delete(answerKey);

    return;
  }

  await kv.set(answerKey, remainingAnswers);
};

const syncRecordingOrThrow = async ({
  call,
  callSyncResult,
  personName,
}: {
  call: AlloCallCompletedEvent;
  callSyncResult: Pick<AlloCallSyncResult, 'outcome'>;
  personName: string | null;
}): Promise<AlloCallRecordingSyncResult> => {
  if (callSyncResult.outcome === 'SKIPPED_DELETED') {
    return { recordingOutcome: 'SKIPPED_DELETED', hasAudio: false };
  }

  const storedSummary = await findStoredSummaryOrThrow(call.id);

  return new AlloCallRecordingSyncService().syncRecordingOrThrow({
    call,
    callId: getAlloCallId(call.id),
    // An edit made in Allo wins over the AI summary a late retry still carries
    summary: storedSummary?.content ?? call.summary,
    personName,
  });
};

// A large download outlasts this function's timeout, so the audio is imported by its own job
const queueAudioImportOrThrow = async ({
  call,
  connectedAccountId,
  recordingSyncResult,
}: {
  call: Pick<
    AlloCallCompletedEvent,
    'id' | 'hasRecording' | 'recordingDownloadUrl'
  >;
  connectedAccountId: string;
  recordingSyncResult: AlloCallRecordingSyncResult;
}): Promise<boolean> => {
  const { recordingOutcome, hasAudio } = recordingSyncResult;

  if (
    !call.hasRecording ||
    hasAudio ||
    (recordingOutcome !== 'CREATED' && recordingOutcome !== 'UPDATED')
  ) {
    return false;
  }

  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      ALLO_IMPORT_RECORDING_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
    retryLimit: ALLO_RECORDING_IMPORT_JOB_RETRY_LIMIT,
    jobs: [
      {
        payload: {
          connectedAccountId,
          alloCallId: call.id,
          recordingDownloadUrl: call.recordingDownloadUrl,
        },
      },
    ],
  });

  return true;
};

const syncCompletedCallOrThrow = async ({
  call,
  registrationService,
}: {
  call: AlloCallCompletedEvent;
  registrationService: Pick<
    AlloWebhookRegistrationService,
    'connectedAccountId'
  >;
}): Promise<AlloWebhookResult> => {
  const answerKey = getAlloCallAnswerKey({
    direction: call.type,
    fromNumber: call.fromNumber,
    toNumber: call.toNumber,
  });
  const answer = findAlloCallAnswer({
    answers: await findAlloCallAnswersOrThrow(answerKey),
    call,
  });
  const { personName, ...callSyncResult } =
    await new AlloCallSyncService().syncCallOrThrow({
      call,
      answeredAt: answer?.answeredAt,
      canCreatePerson: true,
    });

  if (isDefined(answer)) {
    await removeAlloCallAnswerOrThrow({
      answerKey,
      startedAt: answer.startedAt,
    });
  }

  const recordingSyncResult = await syncRecordingOrThrow({
    call,
    callSyncResult,
    personName,
  });
  const isAudioImportQueued = await queueAudioImportOrThrow({
    call,
    connectedAccountId: registrationService.connectedAccountId,
    recordingSyncResult,
  });

  return {
    success: true,
    callId: call.id,
    isAudioImportQueued,
    ...callSyncResult,
    ...recordingSyncResult,
  };
};

const syncSummaryOrThrow = async (
  summary: AlloSummaryUpdatedEvent,
): Promise<AlloWebhookResult> => {
  const storedSummary = await findStoredSummaryOrThrow(summary.callId);

  if (isDefined(storedSummary) && storedSummary.version >= summary.version) {
    return {
      success: true,
      callId: summary.callId,
      summaryOutcome: 'SKIPPED_OLDER',
    };
  }

  await kv.set<StoredSummary>(getSummaryKey(summary.callId), {
    version: summary.version,
    content: summary.content,
  });

  const isUpdated =
    await new AlloCallRecordingSyncService().updateSummaryOrThrow({
      alloCallId: summary.callId,
      summary: summary.content,
    });

  return {
    success: true,
    callId: summary.callId,
    summaryOutcome: isUpdated ? 'UPDATED' : 'STORED',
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

  const answerKey = getAlloCallAnswerKey({
    direction: answer.direction,
    fromNumber: answer.fromNumber,
    toNumber: answer.toNumber,
  });
  const oldestKeptStart =
    Date.parse(startedAt) - ALLO_CALL_ANSWER_RETENTION_MILLISECONDS;
  const otherAnswers = (await findAlloCallAnswersOrThrow(answerKey)).filter(
    (storedAnswer) =>
      storedAnswer.startedAt !== startedAt &&
      Date.parse(storedAnswer.startedAt) > oldestKeptStart,
  );

  await kv.set(answerKey, [...otherAnswers, { startedAt, answeredAt }]);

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

  if ('summary' in event) {
    return syncSummaryOrThrow(event.summary);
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
