import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type LogicFunctionExecuteResult } from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';
import { capLogicFunctionErrorCauses } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/cap-logic-function-error-causes.util';
import { redactSecretValues } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/redact-secret-values.util';

export const redactLogicFunctionExecuteResult = ({
  result,
  secretValues,
}: {
  result: LogicFunctionExecuteResult;
  secretValues: string[] | null;
}): LogicFunctionExecuteResult => {
  // Drivers pass runtime failures through as received, so a field may be missing.
  const redact = (value: string): string =>
    isString(value) ? redactSecretValues({ text: value, secretValues }) : value;

  return {
    ...result,
    logs: redact(result.logs),
    ...(isDefined(result.error) && {
      error: {
        ...result.error,
        // Never withheld: retries are decided from it. Lambda takes it from Error.name, which code can set.
        errorType: isString(result.error.errorType)
          ? redactSecretValues({
              text: result.error.errorType,
              secretValues: secretValues ?? [],
            })
          : result.error.errorType,
        errorMessage: isString(result.error.errorMessage)
          ? capLogicFunctionErrorCauses(redact(result.error.errorMessage))
          : result.error.errorMessage,
        stackTrace: Array.isArray(result.error.stackTrace)
          ? result.error.stackTrace.map(redact)
          : redact(result.error.stackTrace),
      },
    }),
  };
};
