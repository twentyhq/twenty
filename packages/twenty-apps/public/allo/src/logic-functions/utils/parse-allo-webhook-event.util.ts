import { isArray, isNonEmptyString, isNumber, isObject } from '@sniptt/guards';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';

type JsonRecord = Record<string, unknown>;

const isJsonRecord = (value: unknown): value is JsonRecord =>
  isObject(value) && !isArray(value);

const readString = (data: JsonRecord, key: string): string | null => {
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

  const topic = readString(envelope, 'topic');

  if (topic === null) {
    return null;
  }

  if (topic !== 'call.completed') {
    return { topic, call: null };
  }

  const data = envelope.data;

  if (!isJsonRecord(data)) {
    return null;
  }

  const id = readString(data, 'id');

  if (id === null) {
    return null;
  }

  return {
    topic,
    call: {
      id,
      startDate: readString(data, 'start_date'),
      type: readString(data, 'type'),
      result: readString(data, 'result'),
      fromNumber: readString(data, 'from_number'),
      fromName: readString(data, 'from_name'),
      toNumber: readString(data, 'to'),
      toName: readString(data, 'to_name'),
      lengthInMinutes: isNumber(data.length_in_minutes)
        ? data.length_in_minutes
        : null,
      userEmail: readString(data, 'user_email'),
    },
  };
};
