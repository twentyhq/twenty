import { isNull, isString } from '@sniptt/guards';
import { type FieldMetadataDefaultValueIcon } from 'twenty-shared/types';
import { isPlainObject } from 'twenty-shared/utils';

import { isNullEquivalentTextDefaultValue } from './is-null-equivalent-text-default-value.util';

export const nullifyEmptyIconDefaultValue = (
  defaultValue: unknown,
): FieldMetadataDefaultValueIcon | null => {
  if (!isPlainObject(defaultValue)) {
    return null;
  }

  const { name, color, backgroundColor } = defaultValue;

  const iconDefaultValue = {
    name:
      isString(name) && !isNullEquivalentTextDefaultValue(name) ? name : null,
    color:
      isString(color) && !isNullEquivalentTextDefaultValue(color)
        ? color
        : null,
    backgroundColor:
      isString(backgroundColor) &&
      !isNullEquivalentTextDefaultValue(backgroundColor)
        ? backgroundColor
        : null,
  };

  if (Object.values(iconDefaultValue).every(isNull)) {
    return null;
  }

  return iconDefaultValue;
};
