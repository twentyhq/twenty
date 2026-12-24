import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type AircallUtterance } from 'src/logic-functions/types/aircall-utterance.type';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';
import { parseNumericValue } from 'src/logic-functions/utils/parse-numeric-value.util';

export const parseAircallUtterance = (
  value: unknown,
): AircallUtterance | null => {
  if (!isJsonRecord(value) || !isNonEmptyString(value.text)) {
    return null;
  }

  const startSeconds = parseNumericValue(value.start_time);

  if (!isDefined(startSeconds)) {
    return null;
  }

  return {
    text: value.text,
    startSeconds,
    isExternal: value.participant_type === 'external',
    teammateId: parseNumericValue(value.user_id),
  };
};
