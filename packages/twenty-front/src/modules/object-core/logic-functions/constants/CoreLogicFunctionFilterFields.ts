import { msg } from '@lingui/core/macro';
import { IconBolt, IconTextSize } from 'twenty-ui/icon';

import { type CoreObjectFilterField } from '@/object-core/filters/types/CoreObjectFilterField';
import { CORE_LOGIC_FUNCTION_TRIGGER_OPTIONS } from '@/object-core/logic-functions/constants/CoreLogicFunctionTriggerOptions';
import { type CoreLogicFunctionFilterFieldKey } from '@/object-core/logic-functions/types/CoreLogicFunctionFilterFieldKey';

export const CORE_LOGIC_FUNCTION_FILTER_FIELDS: CoreObjectFilterField<CoreLogicFunctionFilterFieldKey>[] =
  [
    {
      key: 'NAME',
      label: msg`Name`,
      filterType: 'TEXT',
      Icon: IconTextSize,
    },
    {
      key: 'TRIGGERS',
      label: msg`Triggers`,
      filterType: 'MULTI_SELECT',
      Icon: IconBolt,
      options: CORE_LOGIC_FUNCTION_TRIGGER_OPTIONS,
    },
  ];
