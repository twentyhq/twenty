import { isNonEmptyString, isNumber } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { buildFullName } from 'src/logic-functions/utils/build-full-name.util';
import { findAircallAudioUrl } from 'src/logic-functions/utils/find-aircall-audio-url.util';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';

const ANONYMOUS_CALLER = 'anonymous';
const MILLISECONDS_PER_SECOND = 1000;

const parseUnixSeconds = (value: unknown): string | null =>
  isNumber(value)
    ? new Date(value * MILLISECONDS_PER_SECOND).toISOString()
    : null;

const parseText = (value: unknown): string | null =>
  isNonEmptyString(value) ? value : null;

const parseRecord = (value: unknown): Record<string, unknown> =>
  isJsonRecord(value) ? value : {};

export const parseAircallCall = (value: unknown): AircallCall | null => {
  if (
    !isJsonRecord(value) ||
    !Number.isSafeInteger(value.id) ||
    (value.direction !== 'inbound' && value.direction !== 'outbound')
  ) {
    return null;
  }

  const contact = parseRecord(value.contact);
  const line = parseRecord(value.number);
  const teammate = parseRecord(value.user);

  return {
    id: String(value.id),
    direction: value.direction === 'inbound' ? 'INBOUND' : 'OUTBOUND',
    startedAt: parseUnixSeconds(value.started_at),
    answeredAt: parseUnixSeconds(value.answered_at),
    endedAt: parseUnixSeconds(value.ended_at),
    hasVoicemail: isNonEmptyString(value.voicemail),
    hasAudio: isDefined(findAircallAudioUrl(value)),
    externalNumber:
      isNonEmptyString(value.raw_digits) &&
      value.raw_digits !== ANONYMOUS_CALLER
        ? value.raw_digits
        : null,
    externalName: buildFullName([
      parseText(contact.first_name),
      parseText(contact.last_name),
    ]),
    lineNumber: parseText(line.digits),
    lineName: parseText(line.name),
    teammateName: parseText(teammate.name),
    teammateEmail: parseText(teammate.email),
  };
};
