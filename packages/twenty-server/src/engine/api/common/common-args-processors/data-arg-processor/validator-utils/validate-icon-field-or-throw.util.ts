import { msg } from '@lingui/core/macro';
import { isNull } from '@sniptt/guards';

import { type AvatarFieldInput } from 'src/engine/api/common/common-args-processors/data-arg-processor/types/avatar-field-input.type';
import { getWrittenAvatarKindSubFieldNames } from 'src/engine/api/common/common-args-processors/data-arg-processor/utils/get-written-avatar-kind-sub-field-names.util';
import { validateAvatarColorSubFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-avatar-color-sub-field-or-throw.util';
import { validateAvatarEmojiSubFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-avatar-emoji-sub-field-or-throw.util';
import { validateAvatarIconNameSubFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-avatar-icon-name-sub-field-or-throw.util';
import { validateFilesFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-files-field-or-throw.util';
import { validateRawJsonFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-raw-json-field-or-throw.util';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { AVATAR_FIELD_MAX_NUMBER_OF_FILES } from 'src/engine/core-modules/file/files-field/constants/avatar-field-max-number-of-files.constant';

const EXPECTED_SHAPE_MESSAGE =
  'Expected an object with properties: iconName, iconColor, emoji, backgroundColor, files.';

export const validateIconFieldOrThrow = ({
  value,
  fieldName,
}: {
  value: unknown;
  fieldName: string;
}): AvatarFieldInput | null => {
  const preValidatedValue = validateRawJsonFieldOrThrow(
    value,
    fieldName,
    EXPECTED_SHAPE_MESSAGE,
  );

  if (isNull(preValidatedValue)) {
    return null;
  }

  const validatedValue: AvatarFieldInput = {};

  for (const [subField, subFieldValue] of Object.entries(preValidatedValue)) {
    switch (subField) {
      case 'iconName':
        validatedValue.iconName = validateAvatarIconNameSubFieldOrThrow({
          value: subFieldValue,
          fieldName: `${fieldName}.${subField}`,
        });
        break;
      case 'emoji':
        validatedValue.emoji = validateAvatarEmojiSubFieldOrThrow({
          value: subFieldValue,
          fieldName: `${fieldName}.${subField}`,
        });
        break;
      case 'iconColor':
      case 'backgroundColor':
        validatedValue[subField] = validateAvatarColorSubFieldOrThrow({
          value: subFieldValue,
          fieldName: `${fieldName}.${subField}`,
        });
        break;
      case 'files':
        validatedValue.files = validateFilesFieldOrThrow(
          subFieldValue,
          `${fieldName}.${subField}`,
          { maxNumberOfValues: AVATAR_FIELD_MAX_NUMBER_OF_FILES },
        );
        break;
      default:
        throw new CommonQueryRunnerException(
          `Invalid subfield ${subField} for icon field "${fieldName}". ${EXPECTED_SHAPE_MESSAGE}`,
          CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
          { userFriendlyMessage: msg`Invalid value for the icon field.` },
        );
    }
  }

  const writtenKindSubFieldNames =
    getWrittenAvatarKindSubFieldNames(validatedValue);

  if (writtenKindSubFieldNames.length > 1) {
    throw new CommonQueryRunnerException(
      `Icon field "${fieldName}" holds only one of an icon, an emoji or an image, but ${writtenKindSubFieldNames.join(', ')} were set together`,
      CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
      {
        userFriendlyMessage: msg`An icon field holds only one of an icon, an emoji or an image.`,
      },
    );
  }

  return validatedValue;
};
