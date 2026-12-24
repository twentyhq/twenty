import { isNonEmptyString, isNumber } from '@sniptt/guards';

import { type AircallUtterance } from 'src/logic-functions/types/aircall-utterance.type';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';

export const parseAircallUtterance = (
  value: unknown,
): AircallUtterance | null =>
  isJsonRecord(value) &&
  isNonEmptyString(value.text) &&
  isNumber(value.start_time)
    ? {
        text: value.text,
        startSeconds: value.start_time,
        isExternal: value.participant_type === 'external',
        teammateId: isNumber(value.user_id) ? value.user_id : null,
      }
    : null;
