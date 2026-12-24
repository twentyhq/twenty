import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isIconName } from 'twenty-shared/glyph';

import { validateTextFieldOrThrow } from 'src/engine/api/common/common-args-processors/data-arg-processor/validator-utils/validate-text-field-or-throw.util';
import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';

export const validateAvatarIconNameSubFieldOrThrow = ({
  value,
  fieldName,
}: {
  value: unknown;
  fieldName: string;
}): string | null => {
  const iconName = validateTextFieldOrThrow(value, fieldName);

  if (isNonEmptyString(iconName) && !isIconName(iconName)) {
    throw new CommonQueryRunnerException(
      `Unknown icon "${iconName}" for avatar field "${fieldName}". Expected a Tabler icon name in PascalCase with the "Icon" prefix, for example "IconRocket".`,
      CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
      { userFriendlyMessage: msg`Unknown icon for avatar.` },
    );
  }

  return iconName;
};
