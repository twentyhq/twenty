import { isNonEmptyString, isNumber } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CALL_COMPLETED_TOPIC } from 'src/constants/allo-call-completed-topic.constant';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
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

export type ParsedAlloWebhookEvent =
  | { topic: typeof ALLO_CALL_COMPLETED_TOPIC; call: AlloCallCompletedEvent }
  | { topic: string; call: null };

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

  if (topic !== ALLO_CALL_COMPLETED_TOPIC) {
    return { topic, call: null };
  }

  const data = envelope.data;

  if (!isJsonRecord(data)) {
    return null;
  }

  const id = readString({ data, key: 'id' });

  if (!isDefined(id)) {
    return null;
  }

  return {
    topic,
    call: {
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
    },
  };
};
