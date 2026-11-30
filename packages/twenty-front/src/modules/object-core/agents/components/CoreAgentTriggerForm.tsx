import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { type AgentTrigger } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { CoreAgentRecordTriggerForm } from '@/object-core/agents/components/CoreAgentRecordTriggerForm';
import { getWorkflowCronTriggerFromCoreAgentTrigger } from '@/object-core/agents/utils/getWorkflowCronTriggerFromCoreAgentTrigger';
import { coreAgentTriggerSchema } from '@/object-core/agents/validation-schemas/coreAgentTriggerSchema';
import { type WorkflowCronTrigger } from '@/workflow/types/Workflow';
import { WorkflowEditTriggerCronForm } from '@/workflow/workflow-trigger/components/WorkflowEditTriggerCronForm';
import { convertScheduleToCronExpression } from '@/workflow/workflow-trigger/utils/convertScheduleToCronExpression';

type CoreAgentTriggerFormProps = {
  trigger: AgentTrigger;
  isReadOnly: boolean;
  onTriggerChange: (nextTrigger: AgentTrigger) => void;
  onConditionFocus?: () => void;
};

export const CoreAgentTriggerForm = ({
  trigger,
  isReadOnly,
  onTriggerChange,
  onConditionFocus,
}: CoreAgentTriggerFormProps) => {
  const [cronTrigger, setCronTrigger] = useState(() =>
    trigger.type === 'CRON'
      ? getWorkflowCronTriggerFromCoreAgentTrigger(trigger)
      : undefined,
  );

  if (trigger.type === 'CRON' && isDefined(cronTrigger)) {
    const handleCronTriggerUpdate = (nextCronTrigger: WorkflowCronTrigger) => {
      setCronTrigger(nextCronTrigger);

      const pattern = convertScheduleToCronExpression(nextCronTrigger);

      if (!isNonEmptyString(pattern)) {
        return;
      }

      const nextTrigger = { ...trigger, settings: { pattern } };

      if (!coreAgentTriggerSchema.safeParse(nextTrigger).success) {
        return;
      }

      onTriggerChange(nextTrigger);
    };

    return (
      <WorkflowEditTriggerCronForm
        trigger={cronTrigger}
        hasFooter={false}
        triggerOptions={
          isReadOnly
            ? { readonly: true }
            : { onTriggerUpdate: handleCronTriggerUpdate }
        }
      />
    );
  }

  if (trigger.type !== 'DATABASE_EVENT') {
    return null;
  }

  return (
    <CoreAgentRecordTriggerForm
      trigger={trigger}
      isReadOnly={isReadOnly}
      onTriggerUpdate={onTriggerChange}
      onConditionFocus={onConditionFocus}
    />
  );
};
