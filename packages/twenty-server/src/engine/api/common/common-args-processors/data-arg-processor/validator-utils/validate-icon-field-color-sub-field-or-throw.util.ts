import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { TAG_COLORS } from 'twenty-shared/constants';
import { isTagColor } from 'twenty-shared/utils';

import { validateTextFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-text-field-or-throw.util';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';

export const validateIconFieldColorSubFieldOrThrow = ({
  value,
  fieldName,
}: {
  value: unknown;
  fieldName: string;
}): string | null => {
  const color = validateTextFieldOrThrow(value, fieldName);

  if (isNonEmptyString(color) && !isTagColor(color)) {
    throw new CommonQueryRunnerException(
      `Invalid color "${color}" for icon field "${fieldName}". Supported colors: ${TAG_COLORS.join(', ')}`,
      CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
      { userFriendlyMessage: msg`Invalid color for the icon field.` },
    );
  }

  return color;
};
