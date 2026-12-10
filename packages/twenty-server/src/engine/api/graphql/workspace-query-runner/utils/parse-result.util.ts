import { isString } from '@sniptt/guards';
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

  const existing = result[parsedFieldKey.parentFieldName];

  const composite: Record<string, unknown> = isPlainObject(existing)
    ? existing
    : {};

  composite[parsedFieldKey.childFieldName] = value;
  result[parsedFieldKey.parentFieldName] = composite;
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
      const value = obj[key];

      if (isPlainObject(value) || Array.isArray(value)) {
        result[key] = parseResult(value);
      } else if (key === '__typename' && isString(value)) {
        result[key] = value.replace(/^_*/, '');
      } else if (isPrefixedCompositeField(key)) {
        handleCompositeKey(result, key, value);
      } else {
        result[key] = value;
      }
    }
  }

  return result;
};
