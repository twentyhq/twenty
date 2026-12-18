import { LOGIC_FUNCTION_ERROR_CAUSE_SEPARATOR } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/logic-function-error-cause-separator.constant';

const MAX_ERROR_CAUSE_LENGTH = 500;

export const capLogicFunctionErrorCauses = (errorMessage: string): string => {
  const [message, ...causes] = errorMessage.split(
    LOGIC_FUNCTION_ERROR_CAUSE_SEPARATOR,
  );

  return [
    message,
    ...causes.map((cause) =>
      Array.from(cause).slice(0, MAX_ERROR_CAUSE_LENGTH).join(''),
    ),
  ].join(LOGIC_FUNCTION_ERROR_CAUSE_SEPARATOR);
};
