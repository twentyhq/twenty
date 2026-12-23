import { isNumber } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CALL_ANSWERED_TOPIC } from 'src/constants/allo-call-answered-topic.constant';
import { ALLO_CALL_COMPLETED_TOPIC } from 'src/constants/allo-call-completed-topic.constant';
import { ALLO_SUMMARY_UPDATED_TOPIC } from 'src/constants/allo-summary-updated-topic.constant';
import { type AlloCallAnsweredEvent } from 'src/logic-functions/types/allo-call-answered-event.type';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { type AlloSummaryUpdatedEvent } from 'src/logic-functions/types/allo-summary-updated-event.type';
import { isAlloCallDirection } from 'src/logic-functions/utils/is-allo-call-direction.util';
import {
  isJsonRecord,
  type JsonRecord,
} from 'src/logic-functions/utils/is-json-record.util';
import { readAlloDate } from 'src/logic-functions/utils/read-allo-date.util';
import { readAlloString } from 'src/logic-functions/utils/read-allo-string.util';
import { readAlloTranscriptions } from 'src/logic-functions/utils/read-allo-transcriptions.util';

const parseJsonOrUndefined = (rawBody: string): unknown => {
  try {
    return JSON.parse(rawBody);
  } catch {
    return undefined;
  }
};

const parseCallCompleted = (
  data: JsonRecord,
): AlloCallCompletedEvent | null => {
  const id = readAlloString({ data, key: 'id' });
  const type = readAlloString({ data, key: 'type' });

  if (!isDefined(id) || !isAlloCallDirection(type)) {
    return null;
  }

  const recordingDownloadUrl = readAlloString({
    data,
    key: 'recording_download_url',
  });

  return {
    id,
    startDate: readAlloDate({ data, key: 'start_date', callId: id }),
    type,
    result: readAlloString({ data, key: 'result' }),
    fromNumber: readAlloString({ data, key: 'from_number' }),
    fromName: readAlloString({ data, key: 'from_name' }),
    toNumber: readAlloString({ data, key: 'to' }),
    toName: readAlloString({ data, key: 'to_name' }),
    lengthInMinutes: isNumber(data.length_in_minutes)
      ? data.length_in_minutes
      : null,
    userEmail: readAlloString({ data, key: 'user_email' }),
    hasRecording:
      isDefined(recordingDownloadUrl) ||
      isDefined(readAlloString({ data, key: 'recording_url' })),
    recordingDownloadUrl,
    summary: readAlloString({ data, key: 'summary' }),
    transcriptions: readAlloTranscriptions({
      value: data.transcriptions,
      callId: id,
    }),
  };
};

const parseCallAnswered = (data: JsonRecord): AlloCallAnsweredEvent | null => {
  const startedAt = readAlloString({ data, key: 'started_at' });
  const answeredAt = readAlloString({ data, key: 'answered_at' });

  if (!isDefined(startedAt) || !isDefined(answeredAt)) {
    return null;
  }

  return {
    fromNumber: readAlloString({ data, key: 'from_number' }),
    toNumber: readAlloString({ data, key: 'to_number' }),
    direction: readAlloString({ data, key: 'direction' }),
    startedAt,
    answeredAt,
  };
};

const parseSummaryUpdated = (
  data: JsonRecord,
): AlloSummaryUpdatedEvent | null => {
  const callId = readAlloString({ data, key: 'call_id' });
  const content = readAlloString({ data, key: 'content' });

  if (
    !isDefined(callId) ||
    !isDefined(content) ||
    !isNumber(data.version) ||
    !Number.isSafeInteger(data.version)
  ) {
    return null;
  }

  return { callId, content, version: data.version };
};

export type ParsedAlloWebhookEvent =
  | { topic: typeof ALLO_CALL_COMPLETED_TOPIC; call: AlloCallCompletedEvent }
  | { topic: typeof ALLO_CALL_ANSWERED_TOPIC; answer: AlloCallAnsweredEvent }
  | {
      topic: typeof ALLO_SUMMARY_UPDATED_TOPIC;
      summary: AlloSummaryUpdatedEvent;
    }
  | { topic: string; ignored: true };

export const parseAlloWebhookEvent = (
  rawBody: string,
): ParsedAlloWebhookEvent | null => {
  const envelope = parseJsonOrUndefined(rawBody);

  if (!isJsonRecord(envelope)) {
    return null;
  }

  const topic = readAlloString({ data: envelope, key: 'topic' });

  if (!isDefined(topic)) {
    return null;
  }

  const data = envelope.data;

  switch (topic) {
    case ALLO_CALL_COMPLETED_TOPIC: {
      const call = isJsonRecord(data) ? parseCallCompleted(data) : null;

      return isDefined(call) ? { topic, call } : null;
    }
    case ALLO_CALL_ANSWERED_TOPIC: {
      const answer = isJsonRecord(data) ? parseCallAnswered(data) : null;

      return isDefined(answer) ? { topic, answer } : null;
    }
    case ALLO_SUMMARY_UPDATED_TOPIC: {
      const summary = isJsonRecord(data) ? parseSummaryUpdated(data) : null;

      return isDefined(summary) ? { topic, summary } : null;
    }
    default:
      return { topic, ignored: true };
  }
};
