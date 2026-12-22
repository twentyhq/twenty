import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { QUOTED_STRING_REGEX, TAG_COLORS } from 'twenty-shared/constants';
import { type FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isTagColor } from 'twenty-shared/utils';

import { AVATAR_FIELD_MAX_NUMBER_OF_FILES } from 'src/engine/metadata-modules/field-metadata/constants/avatar-field-max-number-of-files.constant';
import { FieldMetadataExceptionCode } from 'src/engine/metadata-modules/field-metadata/field-metadata.exception';
import { type FlatFieldMetadataValidationError } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-validation-error.type';
import { isNullEquivalentTextDefaultValue } from 'src/engine/metadata-modules/flat-field-metadata/utils/is-null-equivalent-text-default-value.util';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';

const isDefaultSubFieldSet = (
  defaultSubFieldValue: string | null | undefined,
): defaultSubFieldValue is string =>
  isNonEmptyString(defaultSubFieldValue) &&
  !isNullEquivalentTextDefaultValue(defaultSubFieldValue);

export const validateAvatarFlatFieldMetadata = ({
  flatEntityToValidate: { defaultValue, universalSettings },
}: {
  flatEntityToValidate: Pick<
    UniversalFlatFieldMetadata<FieldMetadataType.AVATAR>,
    'defaultValue' | 'universalSettings'
  >;
}): FlatFieldMetadataValidationError[] => {
  const errors: FlatFieldMetadataValidationError[] = [];

  if (
    universalSettings?.maxNumberOfValues !== AVATAR_FIELD_MAX_NUMBER_OF_FILES
  ) {
    errors.push({
      code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      message: `Avatar field settings must set maxNumberOfValues to ${AVATAR_FIELD_MAX_NUMBER_OF_FILES}`,
      userFriendlyMessage: msg`An avatar holds only one image`,
    });
  }

  if (!isDefined(defaultValue)) {
    return errors;
  }

  if (
    isDefaultSubFieldSet(defaultValue.iconName) &&
    isDefaultSubFieldSet(defaultValue.emoji)
  ) {
    errors.push({
      code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      message: 'Avatar default value cannot set both an icon and an emoji',
      userFriendlyMessage: msg`Avatar default value holds only one of an icon or an emoji`,
    });
  }

  const unsupportedDefaultColors = [
    defaultValue.iconColor,
    defaultValue.backgroundColor,
  ]
    .filter(isDefaultSubFieldSet)
    .filter(
      (defaultColor) =>
        !isTagColor(defaultColor.replace(QUOTED_STRING_REGEX, '$1')),
    );

  return [
    ...errors,
    ...unsupportedDefaultColors.map((defaultColor) => ({
      code: FieldMetadataExceptionCode.INVALID_FIELD_INPUT,
      message: `Avatar default color ${defaultColor} is not supported. Supported colors: ${TAG_COLORS.join(', ')}`,
      userFriendlyMessage: msg`Avatar default value has an unsupported color`,
      value: defaultColor,
    })),
  ];
};
