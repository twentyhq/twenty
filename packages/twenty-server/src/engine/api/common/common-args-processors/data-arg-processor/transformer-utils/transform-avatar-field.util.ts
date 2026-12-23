import { isNull, isUndefined } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { transformTextField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-text-field.util';
import { type AvatarFieldInput } from 'src/engine/api/common/common-args-processors/data-arg-processor/types/avatar-field-input.type';
import { getWrittenAvatarKindSubFieldNames } from 'src/engine/api/common/common-args-processors/data-arg-processor/utils/get-written-avatar-kind-sub-field-names.util';

const CLEARED_AVATAR_KINDS = { iconName: null, emoji: null, files: [] };

const transformOptionalTextSubField = (
  value: string | null | undefined,
): string | null | undefined =>
  isUndefined(value) ? undefined : transformTextField(value);

export const transformAvatarField = (
  value: AvatarFieldInput | null,
): AvatarFieldInput | null => {
  if (isNull(value)) {
    return null;
  }

  const transformedValue: AvatarFieldInput = {
    iconName: transformOptionalTextSubField(value.iconName),
    iconColor: transformOptionalTextSubField(value.iconColor),
    emoji: transformOptionalTextSubField(value.emoji),
    backgroundColor: transformOptionalTextSubField(value.backgroundColor),
    files: isNull(value.files) ? [] : value.files,
  };

  const [writtenKindSubFieldName] =
    getWrittenAvatarKindSubFieldNames(transformedValue);

  if (!isDefined(writtenKindSubFieldName)) {
    return transformedValue;
  }

  return {
    ...transformedValue,
    ...CLEARED_AVATAR_KINDS,
    [writtenKindSubFieldName]: transformedValue[writtenKindSubFieldName],
  };
};
