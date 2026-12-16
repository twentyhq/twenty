import { isNonEmptyString } from '@sniptt/guards';

import { type JsonRecord } from 'src/logic-functions/utils/is-json-record.util';

export const readAlloString = ({
  data,
  key,
}: {
  data: JsonRecord;
  key: string;
}): string | null => {
  const value = data[key];

  return isNonEmptyString(value) ? value : null;
};
