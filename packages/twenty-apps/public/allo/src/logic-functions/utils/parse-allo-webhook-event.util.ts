import { isArray, isNonEmptyString, isNumber } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CALL_ANSWERED_TOPIC } from 'src/constants/allo-call-answered-topic.constant';
import { ALLO_CALL_COMPLETED_TOPIC } from 'src/constants/allo-call-completed-topic.constant';
import { ALLO_SUMMARY_UPDATED_TOPIC } from 'src/constants/allo-summary-updated-topic.constant';
import { type AlloCallAnsweredEvent } from 'src/logic-functions/types/allo-call-answered-event.type';
import {
  type AlloCallCompletedEvent,
  type AlloTranscriptionEntry,
} from 'src/logic-functions/types/allo-call-completed-event.type';
import { type AlloSummaryUpdatedEvent } from 'src/logic-functions/types/allo-summary-updated-event.type';
import {
  isJsonRecord,
  type JsonRecord,
} from 'src/logic-functions/utils/is-json-record.util';

const readString = ({
  data,
  key,
}: {
  data: JsonRecord;
  key: string;
}): string | null => {
  const value = data[key];

  return isNonEmptyString(value) ? value : null;
};

const parseJsonOrUndefined = (rawBody: string): unknown => {
  try {
    return JSON.parse(rawBody);
  } catch {
    return undefined;
  }
};

const readTranscription = (entry: JsonRecord): AlloTranscriptionEntry[] => {
  const text = readString({ data: entry, key: 'text' });

  if (!isDefined(text)) {
    return [];
  }

  return [
    {
      source: readString({ data: entry, key: 'source' }),
      time: readString({ data: entry, key: 'time' }),
      text,
    },
  ];
};

const readTranscriptions = (value: unknown): AlloTranscriptionEntry[] => {
  if (!isArray(value)) {
    return [];
  }

  return value.filter(isJsonRecord).flatMap(readTranscription);
};

const parseCallCompleted = (
  data: JsonRecord,
): AlloCallCompletedEvent | null => {
  const id = readString({ data, key: 'id' });

  if (!isDefined(id)) {
    return null;
  }

  const recordingDownloadUrl = readString({
    data,
    key: 'recording_download_url',
  });

  return {
    id,
    startDate: readString({ data, key: 'start_date' }),
    type: readString({ data, key: 'type' }),
    result: readString({ data, key: 'result' }),
    fromNumber: readString({ data, key: 'from_number' }),
    fromName: readString({ data, key: 'from_name' }),
    toNumber: readString({ data, key: 'to' }),
    toName: readString({ data, key: 'to_name' }),
    lengthInMinutes: isNumber(data.length_in_minutes)
      ? data.length_in_minutes
      : null,
    userEmail: readString({ data, key: 'user_email' }),
    hasRecording:
      isDefined(recordingDownloadUrl) ||
      isDefined(readString({ data, key: 'recording_url' })),
    recordingDownloadUrl,
    summary: readString({ data, key: 'summary' }),
    transcriptions: readTranscriptions(data.transcriptions),
  };
};

const parseCallAnswered = (data: JsonRecord): AlloCallAnsweredEvent | null => {
  const startedAt = readString({ data, key: 'started_at' });
  const answeredAt = readString({ data, key: 'answered_at' });

  if (!isDefined(startedAt) || !isDefined(answeredAt)) {
    return null;
  }

  return {
    fromNumber: readString({ data, key: 'from_number' }),
    toNumber: readString({ data, key: 'to_number' }),
    direction: readString({ data, key: 'direction' }),
    startedAt,
    answeredAt,
  };
};

const parseSummaryUpdated = (
  data: JsonRecord,
): AlloSummaryUpdatedEvent | null => {
  const callId = readString({ data, key: 'call_id' });
  const content = readString({ data, key: 'content' });

  if (!isDefined(callId) || !isDefined(content) || !isNumber(data.version)) {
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

  const topic = readString({ data: envelope, key: 'topic' });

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
