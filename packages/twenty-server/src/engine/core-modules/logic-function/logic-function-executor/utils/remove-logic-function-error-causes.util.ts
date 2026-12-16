import { isString } from '@sniptt/guards';

import { LOGIC_FUNCTION_ERROR_CAUSE_SEPARATOR } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/logic-function-error-cause-separator.constant';

export const removeLogicFunctionErrorCauses = (errorMessage: string): string =>
  isString(errorMessage)
    ? errorMessage.split(LOGIC_FUNCTION_ERROR_CAUSE_SEPARATOR, 1)[0]
    : errorMessage;
