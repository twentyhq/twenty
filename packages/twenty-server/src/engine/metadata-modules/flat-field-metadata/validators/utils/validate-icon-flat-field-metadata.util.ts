import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { QUOTED_STRING_REGEX, TAG_COLORS } from 'twenty-shared/constants';
import { type FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isTagColor } from 'twenty-shared/utils';

import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type FlatFieldMetadataTypeValidationArgs } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-type-validator.type';
import { type FlatFieldMetadataValidationError } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-validation-error.type';
import { isNullEquivalentTextDefaultValue } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-null-equivalent-text-default-value.util';

export const validateIconFlatFieldMetadata = ({
  flatEntityToValidate,
}: FlatFieldMetadataTypeValidationArgs<FieldMetadataType.ICON>): FlatFieldMetadataValidationError[] => {
  const defaultValue = flatEntityToValidate.defaultValue;

  if (!isDefined(defaultValue)) {
    return [];
  }

  return [defaultValue.color, defaultValue.backgroundColor]
    .filter(isNonEmptyString)
    .filter(
      (defaultColor) =>
        !isNullEquivalentTextDefaultValue(defaultColor) &&
        !isTagColor(defaultColor.replace(QUOTED_STRING_REGEX, '$1')),
    )
    .map((defaultColor) => ({
      code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      message: `Icon default color ${defaultColor} is not supported. Supported colors: ${TAG_COLORS.join(', ')}`,
      userFriendlyMessage: msg`Icon default value has an unsupported color`,
      value: defaultColor,
    }));
};
