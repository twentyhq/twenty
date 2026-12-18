import { isArray, isNumber } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';
import { readAlloDate } from 'src/logic-functions/utils/read-allo-date.util';
import { readAlloString } from 'src/logic-functions/utils/read-allo-string.util';
import { readAlloTranscriptions } from 'src/logic-functions/utils/read-allo-transcriptions.util';

const SECONDS_PER_MINUTE = 60;

const readFirstContactName = (contacts: unknown): string | null => {
  const firstContact = isArray(contacts) ? contacts[0] : undefined;

  return isJsonRecord(firstContact)
    ? readAlloString({ data: firstContact, key: 'name' })
    : null;
};

const ALLO_CALL_DIRECTIONS = ['INBOUND', 'OUTBOUND'];

const readSeconds = (value: unknown): number | null =>
  isNumber(value) ? value : null;

export const parseAlloConversationCall = (
  item: unknown,
): AlloCallCompletedEvent | null => {
  if (!isJsonRecord(item) || item.type !== 'CALL') {
    return null;
  }

  const id = readAlloString({ data: item, key: 'id' });
  const direction = readAlloString({ data: item, key: 'direction' });

  if (
    !isDefined(id) ||
    !isDefined(direction) ||
    !ALLO_CALL_DIRECTIONS.includes(direction)
  ) {
    return null;
  }

  const user = isJsonRecord(item.user) ? item.user : null;
  const lineSide = {
    number: readAlloString({ data: item, key: 'allo_number' }),
    name: isDefined(user) ? readAlloString({ data: user, key: 'name' }) : null,
  };
  const contactSide = {
    number: readAlloString({ data: item, key: 'contact_number' }),
    name: readFirstContactName(item.contacts),
  };
  const [fromSide, toSide] =
    direction === 'OUTBOUND'
      ? [lineSide, contactSide]
      : [contactSide, lineSide];
  const recordingDownloadUrl = readAlloString({
    data: item,
    key: 'recording_download_url',
  });
  // Allo's own call length is the talk time; duration also counts the ringing
  const lengthInSeconds =
    readSeconds(item.recording_duration) ?? readSeconds(item.duration);

  return {
    id,
    startDate: readAlloDate({ data: item, key: 'date', callId: id }),
    type: direction,
    result: readAlloString({ data: item, key: 'result' }),
    fromNumber: fromSide.number,
    fromName: fromSide.name,
    toNumber: toSide.number,
    toName: toSide.name,
    lengthInMinutes: isDefined(lengthInSeconds)
      ? lengthInSeconds / SECONDS_PER_MINUTE
      : null,
    userEmail: isDefined(user)
      ? readAlloString({ data: user, key: 'email' })
      : null,
    hasRecording:
      isDefined(recordingDownloadUrl) ||
      isDefined(readAlloString({ data: item, key: 'recording_url' })),
    recordingDownloadUrl,
    summary: readAlloString({ data: item, key: 'summary' }),
    transcriptions: readAlloTranscriptions({
      value: item.transcript,
      callId: id,
    }),
  };
};
