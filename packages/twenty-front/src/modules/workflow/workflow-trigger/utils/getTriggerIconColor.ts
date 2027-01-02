import { type WorkflowTriggerType } from '@/workflow/types/Workflow';
import { themeCssVariables } from 'twenty-ui/theme';

export const getTriggerIconColor = (
  triggerType: WorkflowTriggerType,
): string =>
  triggerType === 'DATABASE_EVENT'
    ? themeCssVariables.color.blue9
    : themeCssVariables.color.purple9;
