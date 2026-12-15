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

const readDate = ({
  data,
  key,
  callId,
}: {
  data: JsonRecord;
  key: string;
  callId: string;
}): string | null => {
  const value = readString({ data, key });

  if (!isDefined(value) || !Number.isNaN(Date.parse(value))) {
    return value;
  }

  console.warn(
    `Allo call ${callId} sent ${key} "${value}", which is not a date`,
  );

  return null;
};

const readTranscription = ({
  entry,
  callId,
}: {
  entry: JsonRecord;
  callId: string;
}): AlloTranscriptionEntry | null => {
  const text = readString({ data: entry, key: 'text' });

  if (!isDefined(text)) {
    console.warn(`Allo call ${callId} sent a transcription entry without text`);

    return null;
  }

  return {
    source: readString({ data: entry, key: 'source' }),
    time: readDate({ data: entry, key: 'time', callId }),
    text,
  };
};

const readTranscriptions = ({
  value,
  callId,
}: {
  value: unknown;
  callId: string;
}): AlloTranscriptionEntry[] => {
  if (!isArray(value)) {
    return [];
  }

  return value
    .filter(isJsonRecord)
    .map((entry) => readTranscription({ entry, callId }))
    .filter(isDefined);
};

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
    startDate: readDate({ data, key: 'start_date', callId: id }),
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
    transcriptions: readTranscriptions({
      value: data.transcriptions,
      callId: id,
    }),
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
