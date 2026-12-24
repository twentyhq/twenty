import { isNonEmptyArray } from '@sniptt/guards';
import { parseLogicFunctionExternalDependencies } from 'twenty-shared/application';
import { doNotTranslate } from 'twenty-shared/i18n';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

export const toLogicFunctionExternalDependenciesOrThrow = (
  logicFunctionExternalDependencies: unknown,
): string[] | null => {
  const { dependencies, errors } = parseLogicFunctionExternalDependencies(
    logicFunctionExternalDependencies ?? undefined,
  );

  if (isNonEmptyArray(errors)) {
    throw new ApplicationException(
      doNotTranslate(errors.join('; ')),
      ApplicationExceptionCode.INVALID_INPUT,
    );
  }

  return dependencies ?? null;
};
