import { isArray } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type AlloTranscriptionEntry } from 'src/logic-functions/types/allo-call-completed-event.type';
import {
  isJsonRecord,
  type JsonRecord,
} from 'src/logic-functions/utils/is-json-record.util';
import { readAlloDate } from 'src/logic-functions/utils/read-allo-date.util';
import { readAlloString } from 'src/logic-functions/utils/read-allo-string.util';

const readTranscription = ({
  entry,
  callId,
}: {
  entry: JsonRecord;
  callId: string;
}): AlloTranscriptionEntry | null => {
  const text = readAlloString({ data: entry, key: 'text' });

  if (!isDefined(text)) {
    console.warn(`Allo call ${callId} sent a transcription entry without text`);

    return null;
  }

  return {
    source: readAlloString({ data: entry, key: 'source' }),
    time: readAlloDate({ data: entry, key: 'time', callId }),
    text,
  };
};

export const readAlloTranscriptions = ({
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
