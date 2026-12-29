import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { normalizeEmoji } from 'twenty-shared/glyph';
import { isDefined } from 'twenty-shared/utils';

import { validateTextFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-text-field-or-throw.util';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';

export const validateIconFieldEmojiSubFieldOrThrow = ({
  value,
  fieldName,
}: {
  value: unknown;
  fieldName: string;
}): string | null => {
  const emoji = validateTextFieldOrThrow(value, fieldName);

  if (!isNonEmptyString(emoji)) {
    return emoji;
  }

  const normalizedEmoji = normalizeEmoji(emoji);

  if (!isDefined(normalizedEmoji)) {
    throw new CommonQueryRunnerException(
      `Unknown emoji "${emoji}" for icon field "${fieldName}"`,
      CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
      { userFriendlyMessage: msg`Unknown emoji for the icon field.` },
    );
  }

  return normalizedEmoji;
};
