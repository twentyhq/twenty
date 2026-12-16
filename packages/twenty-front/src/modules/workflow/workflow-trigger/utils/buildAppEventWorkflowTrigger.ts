import { type WorkflowAppEventTrigger } from '@/workflow/types/Workflow';
import { buildAppEventTriggerOutputSchema } from 'twenty-shared/workflow';

export const buildAppEventWorkflowTrigger = (
  appEvent: { universalIdentifier: string; label: string } & Parameters<
    typeof buildAppEventTriggerOutputSchema
  >[0],
): Pick<WorkflowAppEventTrigger, 'name' | 'type' | 'settings'> => ({
  name: appEvent.label,
  type: 'APP_EVENT',
  settings: {
    eventUniversalIdentifier: appEvent.universalIdentifier,
    outputSchema: buildAppEventTriggerOutputSchema(appEvent),
  },
});
