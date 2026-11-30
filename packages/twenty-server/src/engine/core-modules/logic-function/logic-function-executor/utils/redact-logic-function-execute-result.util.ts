import { isString } from '@sniptt/guards';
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
  // Drivers pass runtime failures through as received, so a field may be missing.
  const redact = <TValue>(value: TValue): TValue =>
    isString(value)
      ? (redactSecretValues({ text: value, secretValues }) as TValue)
      : value;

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
