import { inspect } from 'util';

import { msg } from '@lingui/core/macro';
import { isNull, isObject } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';

export const validateRawJsonFieldOrThrow = (
  value: unknown,
  fieldName: string,
  expectedShapeMessage?: string,
): object | string | null => {
  if (isNull(value)) {
    return null;
  }

  const expectedShapeSuffix = isDefined(expectedShapeMessage)
    ? `. ${expectedShapeMessage}`
    : '';

  if (typeof value === 'string') {
    try {
      JSON.parse(value);
    } catch {
      throw new CommonQueryRunnerException(
        `Invalid object value ${inspect(value)} for field "${fieldName}"${expectedShapeSuffix}`,
        CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
        { userFriendlyMessage: msg`Invalid value for JSON.` },
      );
    }

    return value;
  }

  if (!isObject(value)) {
    const inspectedValue = inspect(value);

    throw new CommonQueryRunnerException(
      `Invalid object value ${inspectedValue} for field "${fieldName}"${expectedShapeSuffix}`,
      CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
      { userFriendlyMessage: msg`Invalid value for JSON: "${inspectedValue}"` },
    );
  }

  return value;
};
