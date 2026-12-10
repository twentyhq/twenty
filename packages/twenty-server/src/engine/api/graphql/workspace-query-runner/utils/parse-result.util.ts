import { isPlainObject } from 'twenty-shared/utils';

import {
  isPrefixedCompositeField,
  parseCompositeFieldKey,
} from 'src/engine/api/graphql/workspace-query-builder/utils/composite-field-metadata.util';

export const handleCompositeKey = (
  result: Record<string, unknown>,
  key: string,
  value: unknown,
): void => {
  const parsedFieldKey = parseCompositeFieldKey(key);

  if (!parsedFieldKey) {
    return;
  }

  if (!result[parsedFieldKey.parentFieldName]) {
    result[parsedFieldKey.parentFieldName] = {};
  }

  (result[parsedFieldKey.parentFieldName] as Record<string, unknown>)[
    parsedFieldKey.childFieldName
  ] = value;
};

export const parseResult = (obj: unknown): unknown => {
  if (Array.isArray(obj)) {
    return obj.map((item) => parseResult(item));
  }

  if (!isPlainObject(obj)) {
    return obj;
  }

  const result: Record<string, unknown> = {};

  for (const key in obj) {
    // oxlint-disable-next-line no-prototype-builtins
    if (obj.hasOwnProperty(key)) {
      if (typeof obj[key] === 'object' && obj[key] !== null) {
        result[key] = parseResult(obj[key]);
      } else if (key === '__typename') {
        result[key] = (obj[key] as string).replace(/^_*/, '');
      } else if (isPrefixedCompositeField(key)) {
        handleCompositeKey(result, key, obj[key]);
      } else {
        result[key] = obj[key];
      }
    }
  }

  return result;
};
