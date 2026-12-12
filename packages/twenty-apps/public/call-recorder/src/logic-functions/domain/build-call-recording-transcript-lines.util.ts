import { isArray, isNumber } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { asRecord } from 'src/logic-functions/utils/as-record.util';
import { formatSecondsAsClockTimestamp } from 'src/logic-functions/utils/format-seconds-as-clock-timestamp.util';
import { isNonEmptyString } from 'src/logic-functions/utils/is-non-empty-string.util';

const UNKNOWN_SPEAKER = 'Unknown speaker';

const readEntryStartSeconds = (words: unknown[]): number | undefined => {
  for (const word of words) {
    const relative = asRecord(asRecord(word)?.start_timestamp)?.relative;

    if (isNumber(relative) && Number.isFinite(relative)) {
      return relative;
    }
  }

  return undefined;
};

const buildTranscriptLine = (entry: unknown): string | undefined => {
  const record = asRecord(entry);

  if (!isDefined(record) || !isArray(record.words)) {
    return undefined;
  }

  const text = record.words
    .map((word) => asRecord(word)?.text)
    .filter(isNonEmptyString)
    .map((word) => word.trim())
    .join(' ')
    .trim();

  if (!isNonEmptyString(text)) {
    return undefined;
  }

  const participantName = asRecord(record.participant)?.name;
  const speakerName = isNonEmptyString(participantName)
    ? participantName.trim()
    : UNKNOWN_SPEAKER;

  const startSeconds = readEntryStartSeconds(record.words);
  const timestamp = isDefined(startSeconds)
    ? `[${formatSecondsAsClockTimestamp(startSeconds)}] `
    : '';

  return `${timestamp}${speakerName}: ${text}`;
};

export const buildCallRecordingTranscriptLines = (
  transcript: unknown,
): string[] =>
  isArray(transcript)
    ? transcript.map(buildTranscriptLine).filter(isNonEmptyString)
    : [];
