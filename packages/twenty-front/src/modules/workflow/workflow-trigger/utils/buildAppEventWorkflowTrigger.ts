import { type WorkflowAppEventTrigger } from '@/workflow/types/Workflow';
import { type InputJsonSchema } from 'twenty-shared/logic-function';
import { buildAppEventTriggerOutputSchema } from 'twenty-shared/workflow';

export const buildAppEventWorkflowTrigger = (appEvent: {
  universalIdentifier: string;
  name: string;
  label: string;
  schema: InputJsonSchema;
}): Pick<WorkflowAppEventTrigger, 'name' | 'type' | 'settings'> => ({
  name: appEvent.label,
  type: 'APP_EVENT',
  settings: {
    eventUniversalIdentifier: appEvent.universalIdentifier,
    outputSchema: buildAppEventTriggerOutputSchema(appEvent),
  },
});
