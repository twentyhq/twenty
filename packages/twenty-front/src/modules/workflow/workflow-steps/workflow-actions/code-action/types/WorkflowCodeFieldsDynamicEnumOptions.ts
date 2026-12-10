import { type WorkflowCodeFieldsDynamicEnumCallToAction } from '@/workflow/workflow-steps/workflow-actions/code-action/types/WorkflowCodeFieldsDynamicEnumCallToAction';
import { type SelectOption } from 'twenty-ui/primitives/input';

export type WorkflowCodeFieldsDynamicEnumOptions = {
  options: SelectOption[];
  defaultValue: string | null;
  callToAction: WorkflowCodeFieldsDynamicEnumCallToAction | null;
};
