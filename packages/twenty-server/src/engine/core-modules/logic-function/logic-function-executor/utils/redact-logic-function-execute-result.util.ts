import { isDefined } from 'twenty-shared/utils';

import { type LogicFunctionExecuteResult } from 'src/engine/core-modules/logic-function/logic-function-drivers/interfaces/logic-function-driver.interface';
import { redactSecretValues } from 'src/engine/core-modules/logic-function/logic-function-executor/utils/redact-secret-values.util';

export const redactLogicFunctionExecuteResult = ({
  result,
  secretValues,
}: {
  result: LogicFunctionExecuteResult;
  secretValues: string[];
}): LogicFunctionExecuteResult => {
  const redact = (text: string) => redactSecretValues({ text, secretValues });

  return {
    ...result,
    logs: redact(result.logs),
    ...(isDefined(result.error) && {
      error: {
        ...result.error,
        errorMessage: redact(result.error.errorMessage),
        stackTrace: Array.isArray(result.error.stackTrace)
          ? result.error.stackTrace.map(redact)
          : redact(result.error.stackTrace),
      },
    }),
  };
};
