import { isNull, isUndefined } from '@sniptt/guards';
import { type IconMetadata } from 'twenty-shared/types';

import { transformTextField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-text-field.util';

export const transformIconField = (
  value: Partial<IconMetadata> | null,
): Partial<IconMetadata> | null => {
  if (isNull(value)) {
    return null;
  }

  return {
    name: isUndefined(value.name) ? undefined : transformTextField(value.name),
    color: isUndefined(value.color)
      ? undefined
      : transformTextField(value.color),
    backgroundColor: isUndefined(value.backgroundColor)
      ? undefined
      : transformTextField(value.backgroundColor),
  };
};
