import { type MessageDescriptor } from '@lingui/core';

import { CORE_LOGIC_FUNCTION_TRIGGER_OPTIONS } from '@/object-core/logic-functions/constants/CoreLogicFunctionTriggerOptions';
import { type CoreLogicFunctionTriggerFields } from '@/object-core/logic-functions/types/CoreLogicFunctionTriggerFields';
import { getCoreLogicFunctionTriggers } from '@/object-core/logic-functions/utils/getCoreLogicFunctionTriggers';

export const getCoreLogicFunctionTriggerLabels = (
  logicFunction: CoreLogicFunctionTriggerFields,
): MessageDescriptor[] => {
  const triggers = getCoreLogicFunctionTriggers(logicFunction);

  return CORE_LOGIC_FUNCTION_TRIGGER_OPTIONS.filter(({ value }) =>
    triggers.includes(value),
  ).map(({ label }) => label);
};
