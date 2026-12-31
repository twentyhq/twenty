import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type ThemeColor } from 'twenty-ui/theme';

import { type CoreLogicFunctionTrigger } from '@/object-core/logic-functions/types/CoreLogicFunctionTrigger';

type CoreLogicFunctionTriggerOption = {
  value: CoreLogicFunctionTrigger;
  label: MessageDescriptor;
  color: ThemeColor;
};

export const CORE_LOGIC_FUNCTION_TRIGGER_OPTIONS: CoreLogicFunctionTriggerOption[] =
  [
    { value: 'HTTP', label: msg`HTTP`, color: 'blue' },
    { value: 'SERVER_ROUTE', label: msg`Server route`, color: 'sky' },
    { value: 'CRON', label: msg`Cron`, color: 'orange' },
    { value: 'DATABASE_EVENT', label: msg`Database event`, color: 'green' },
    { value: 'APP_EVENT', label: msg`App event`, color: 'turquoise' },
    { value: 'AI_TOOL', label: msg`AI tool`, color: 'purple' },
    { value: 'WORKFLOW_ACTION', label: msg`Workflow action`, color: 'gray' },
  ];
