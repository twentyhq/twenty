import { isNonEmptyString, isNumber } from '@sniptt/guards';

import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';

const ANONYMOUS_CALLER = 'anonymous';
const MILLISECONDS_PER_SECOND = 1000;

const parseUnixSeconds = (value: unknown): string | null =>
  isNumber(value)
    ? new Date(value * MILLISECONDS_PER_SECOND).toISOString()
    : null;

export const parseAircallCall = (value: unknown): AircallCall | null => {
  if (
    !isJsonRecord(value) ||
    !Number.isSafeInteger(value.id) ||
    (value.direction !== 'inbound' && value.direction !== 'outbound')
  ) {
    return null;
  }

  return {
    id: String(value.id),
    direction: value.direction === 'inbound' ? 'INBOUND' : 'OUTBOUND',
    startedAt: parseUnixSeconds(value.started_at),
    answeredAt: parseUnixSeconds(value.answered_at),
    endedAt: parseUnixSeconds(value.ended_at),
    hasVoicemail: isNonEmptyString(value.voicemail),
    externalNumber:
      isNonEmptyString(value.raw_digits) &&
      value.raw_digits !== ANONYMOUS_CALLER
        ? value.raw_digits
        : null,
  };
};
