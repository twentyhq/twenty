import { isArray, isNonEmptyString } from '@sniptt/guards';

import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';

export const findSelectOptionLabel = ({
  options,
  value,
}: {
  options: unknown;
  value: string;
}): string | null => {
  const option = isArray(options)
    ? options
        .filter(isJsonRecord)
        .find((candidate) => candidate.value === value)
    : undefined;

  return isNonEmptyString(option?.label) ? option.label : null;
};
