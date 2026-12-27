import { isString } from '@sniptt/guards';

import { isExpressionValueDefined } from '@/utils/expression/isExpressionValueDefined';
import { parseJson } from '@/utils/parseJson';

const readJsonValue = (value: unknown): unknown => {
  if (!isString(value)) {
    return value;
  }

  if (value.trim() === 'null') {
    return null;
  }

  return parseJson<unknown>(value) ?? value;
};

// The workflow filter's JSON search: any letter case, over keys and values alike, and nothing is found in an empty value
export const isExpressionJsonIncludingText = (
  value: unknown,
  text: unknown,
): boolean => {
  const jsonValue = readJsonValue(value);

  if (!isExpressionValueDefined(jsonValue) || jsonValue === '') {
    return false;
  }

  const searchedText = isExpressionValueDefined(text) ? String(text) : '';

  return (JSON.stringify(jsonValue) ?? '')
    .toLowerCase()
    .includes(searchedText.toLowerCase());
};
