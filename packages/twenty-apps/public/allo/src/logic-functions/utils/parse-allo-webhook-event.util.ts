import { isArray, isNonEmptyString, isNumber, isObject } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';

type JsonRecord = Record<string, unknown>;

const isJsonRecord = (value: unknown): value is JsonRecord =>
  isObject(value) && !isArray(value);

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
  | { topic: 'call.completed'; call: AlloCallCompletedEvent }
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

  if (topic !== 'call.completed') {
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
