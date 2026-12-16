import { isDefined } from 'twenty-shared/utils';

import { redactSecretValues } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/redact-secret-values.util';

export const redactError = ({
  error,
  secretValues,
}: {
  error: unknown;
  secretValues: string[] | null;
}): Error => {
  if (!(error instanceof Error)) {
    return new Error(redactSecretValues({ text: String(error), secretValues }));
  }

  // Changed in place so callers still match the original exception class.
  error.message = redactSecretValues({ text: error.message, secretValues });

  if (isDefined(error.stack)) {
    error.stack = redactSecretValues({ text: error.stack, secretValues });
  }

  return error;
};
