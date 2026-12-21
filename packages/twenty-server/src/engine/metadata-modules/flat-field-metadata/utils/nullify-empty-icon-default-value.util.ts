import { isNull } from '@sniptt/guards';
import {
  type FieldMetadataDefaultValueForAnyType,
  type FieldMetadataDefaultValueIcon,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isNullEquivalentTextDefaultValue } from './is-null-equivalent-text-default-value.util';

export const nullifyEmptyIconDefaultValue = (
  defaultValue: FieldMetadataDefaultValueForAnyType,
): FieldMetadataDefaultValueForAnyType => {
  if (!isDefined(defaultValue)) {
    return null;
  }

  const iconDefaultValue =
    defaultValue as Partial<FieldMetadataDefaultValueIcon>;

  const name = isNullEquivalentTextDefaultValue(iconDefaultValue.name)
    ? null
    : (iconDefaultValue.name ?? null);
  const color = isNullEquivalentTextDefaultValue(iconDefaultValue.color)
    ? null
    : (iconDefaultValue.color ?? null);
  const backgroundColor = isNullEquivalentTextDefaultValue(
    iconDefaultValue.backgroundColor,
  )
    ? null
    : (iconDefaultValue.backgroundColor ?? null);

  if (isNull(name) && isNull(color) && isNull(backgroundColor)) {
    return null;
  }

  return { name, color, backgroundColor };
};
