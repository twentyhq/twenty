import { msg } from '@lingui/core/macro';
import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import {
  type FieldMetadataDefaultValueAvatar,
  type AvatarMetadata,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { transformIconField } from 'src/engine/api/common/common-args-processors/data-arg-processor/transformer-utils/transform-icon-field.util';
import { validateIconFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-icon-field-or-throw.util';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';

export const normalizeIconDefaultValueOrThrow = ({
  defaultValue,
  fieldName,
}: {
  defaultValue: unknown;
  fieldName: string;
}):
  | (FieldMetadataDefaultValueAvatar & Pick<AvatarMetadata, 'files'>)
  | null => {
  if (!isDefined(defaultValue)) {
    return null;
  }

  const validatedDefaultValue = validateIconFieldOrThrow({
    value: defaultValue,
    fieldName,
  });

  if (isNonEmptyArray(validatedDefaultValue?.files)) {
    throw new CommonQueryRunnerException(
      `Icon field "${fieldName}" cannot take an image as its default value`,
      CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
      {
        userFriendlyMessage: msg`An icon field cannot take an image as its default value.`,
      },
    );
  }

  const {
    iconName = null,
    iconColor = null,
    emoji = null,
    backgroundColor = null,
  } = transformIconField(validatedDefaultValue);

  if (!isNonEmptyString(iconName) && !isNonEmptyString(emoji)) {
    throw new CommonQueryRunnerException(
      `Default value of icon field "${fieldName}" must set an icon or an emoji`,
      CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
      {
        userFriendlyMessage: msg`The default value of an icon field must set an icon or an emoji.`,
      },
    );
  }

  return { iconName, iconColor, emoji, backgroundColor, files: null };
};
