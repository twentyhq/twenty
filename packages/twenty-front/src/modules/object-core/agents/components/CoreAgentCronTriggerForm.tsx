import { useState } from 'react';
import {
  type AgentCronTrigger,
  agentCronTriggerSchema,
} from 'twenty-shared/application';

import { TriggerScheduleFields } from '@/triggers/components/TriggerScheduleFields';
import { type TriggerSchedule } from '@/triggers/types/TriggerSchedule';
import { convertCronExpressionToSchedule } from '@/triggers/utils/convertCronExpressionToSchedule';
import { convertScheduleToCronExpression } from '@/triggers/utils/convertScheduleToCronExpression';

type CoreAgentCronTriggerFormProps = {
  trigger: AgentCronTrigger;
  onTriggerUpdate: (trigger: AgentCronTrigger) => void;
  isReadOnly: boolean;
};

export const CoreAgentCronTriggerForm = ({
  trigger,
  onTriggerUpdate,
  isReadOnly,
}: CoreAgentCronTriggerFormProps) => {
  // Kept apart from the pattern, which cannot tell a custom schedule from a simple one
  const [triggerSchedule, setTriggerSchedule] = useState(() =>
    convertCronExpressionToSchedule(trigger.settings.pattern),
  );

  const handleTriggerScheduleChange = (nextSchedule: TriggerSchedule) => {
    setTriggerSchedule(nextSchedule);

    const nextTrigger = {
      ...trigger,
      settings: { pattern: convertScheduleToCronExpression(nextSchedule) },
    };

    if (agentCronTriggerSchema.safeParse(nextTrigger).success) {
      onTriggerUpdate(nextTrigger);
    }
  };

  return (
    <TriggerScheduleFields
      triggerSchedule={triggerSchedule}
      onTriggerScheduleChange={handleTriggerScheduleChange}
      isReadOnly={isReadOnly}
    />
  );
};
