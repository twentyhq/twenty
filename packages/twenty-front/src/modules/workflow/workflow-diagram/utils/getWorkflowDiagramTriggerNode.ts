import { AUTOMATICALLY_LAID_OUT_NODE_PLACEHOLDER_POSITION } from '@/workflow/workflow-diagram/constants/AutomaticallyLaidOutNodePlaceholderPosition';
import { type WorkflowTrigger } from '@/workflow/types/Workflow';
import { getWorkflowStepDisplayName } from '@/workflow/utils/getWorkflowStepDisplayName';
import { splitWorkflowTriggerEventName } from '@/workflow/utils/splitWorkflowTriggerEventName';
import { type WorkflowDiagramStepNodeData } from '@/workflow/workflow-diagram/types/WorkflowDiagram';
import { DATABASE_TRIGGER_TYPES } from '@/workflow/workflow-trigger/constants/DatabaseTriggerTypes';
import { getTriggerIcon } from '@/workflow/workflow-trigger/utils/getTriggerIcon';
import { type Node } from '@xyflow/react';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { TRIGGER_STEP_ID } from 'twenty-shared/workflow';

export const getWorkflowDiagramTriggerNode = ({
  trigger,
}: {
  trigger: WorkflowTrigger;
}): Node<WorkflowDiagramStepNodeData> => {
  let triggerDefaultLabel: string;
  let triggerIcon: string | undefined;

  switch (trigger.type) {
    case 'MANUAL': {
      triggerDefaultLabel = doNotTranslate('Manual trigger');
      triggerIcon = getTriggerIcon(trigger);

      break;
    }
    case 'CRON': {
      triggerDefaultLabel = doNotTranslate('On a schedule');
      triggerIcon = getTriggerIcon(trigger);

      break;
    }
    case 'WEBHOOK': {
      triggerDefaultLabel = doNotTranslate('Webhook');
      triggerIcon = getTriggerIcon(trigger);

      break;
    }
    case 'APP_EVENT': {
      triggerDefaultLabel = doNotTranslate('App event');
      triggerIcon = getTriggerIcon(trigger);

      break;
    }
    case 'DATABASE_EVENT': {
      const triggerEvent = splitWorkflowTriggerEventName(
        trigger.settings.eventName,
      );

      triggerDefaultLabel =
        DATABASE_TRIGGER_TYPES.find((item) => item.event === triggerEvent.event)
          ?.defaultLabel ?? '';

      triggerIcon = getTriggerIcon(trigger);

      break;
    }
    default: {
      return assertUnreachable(
        trigger,
        `Expected the trigger "${JSON.stringify(trigger)}" to be supported.`,
      );
    }
  }

  return {
    id: TRIGGER_STEP_ID,
    data: {
      nodeType: 'trigger',
      triggerType: trigger.type,
      name: getWorkflowStepDisplayName({
        name: isDefined(trigger.name) ? trigger.name : triggerDefaultLabel,
        type: trigger.type,
      }),
      icon: triggerIcon,
      ...(trigger.type === 'APP_EVENT'
        ? {
            eventUniversalIdentifier: trigger.settings.eventUniversalIdentifier,
          }
        : {}),
      stepId: 'trigger',
      hasNextStepIds:
        isDefined(trigger.nextStepIds) && trigger.nextStepIds.length > 0,
    } satisfies WorkflowDiagramStepNodeData,
    position:
      trigger.position ?? AUTOMATICALLY_LAID_OUT_NODE_PLACEHOLDER_POSITION,
  };
};
