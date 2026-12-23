import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isEmoji } from 'twenty-shared/glyph';

import { validateTextFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-text-field-or-throw.util';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';

export const validateAvatarEmojiSubFieldOrThrow = ({
  value,
  fieldName,
}: {
  value: unknown;
  fieldName: string;
}): string | null => {
  const emoji = validateTextFieldOrThrow(value, fieldName);

  if (isNonEmptyString(emoji) && !isEmoji(emoji)) {
    throw new CommonQueryRunnerException(
      `Unknown emoji "${emoji}" for avatar field "${fieldName}"`,
      CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
      { userFriendlyMessage: msg`Unknown emoji for avatar.` },
    );
  }

  return emoji;
};
