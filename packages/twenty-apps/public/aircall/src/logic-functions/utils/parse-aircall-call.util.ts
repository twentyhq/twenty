import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { buildFullName } from 'src/logic-functions/utils/build-full-name.util';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';
import { parseNumericValue } from 'src/logic-functions/utils/parse-numeric-value.util';

const ANONYMOUS_CALLER = 'anonymous';
const MILLISECONDS_PER_SECOND = 1000;

const parseUnixSeconds = (value: unknown): string | null => {
  const seconds = parseNumericValue(value);

  return isDefined(seconds)
    ? new Date(seconds * MILLISECONDS_PER_SECOND).toISOString()
    : null;
};

const parseText = (value: unknown): string | null =>
  isNonEmptyString(value) ? value : null;

const parseRecord = (value: unknown): Record<string, unknown> =>
  isJsonRecord(value) ? value : {};

export const parseAircallCall = (value: unknown): AircallCall | null => {
  if (!isJsonRecord(value)) {
    return null;
  }

  const id = parseNumericValue(value.id);

  if (
    !Number.isSafeInteger(id) ||
    (value.direction !== 'inbound' && value.direction !== 'outbound')
  ) {
    return null;
  }

  const contact = parseRecord(value.contact);
  const line = parseRecord(value.number);
  const teammate = parseRecord(value.user);
  const externalFirstName = parseText(contact.first_name);
  const externalLastName = parseText(contact.last_name);

  return {
    id: String(id),
    direction: value.direction === 'inbound' ? 'INBOUND' : 'OUTBOUND',
    startedAt: parseUnixSeconds(value.started_at),
    answeredAt: parseUnixSeconds(value.answered_at),
    endedAt: parseUnixSeconds(value.ended_at),
    hasVoicemail: isNonEmptyString(value.voicemail),
    hasRecording: isNonEmptyString(value.recording),
    externalNumber:
      isNonEmptyString(value.raw_digits) &&
      value.raw_digits !== ANONYMOUS_CALLER
        ? value.raw_digits
        : null,
    externalName: buildFullName([externalFirstName, externalLastName]),
    externalFirstName,
    externalLastName,
    lineNumber: parseText(line.digits),
    lineName: parseText(line.name),
    teammateName: parseText(teammate.name),
    teammateEmail: parseText(teammate.email),
  };
};
