import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';
import { type WorkflowCodeFieldsDynamicEnumOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/types/WorkflowCodeFieldsDynamicEnumOptions';

export const workflowCodeFieldsDynamicEnumOptionsFamilyState =
  createAtomFamilyState<WorkflowCodeFieldsDynamicEnumOptions, string>({
    key: 'workflowCodeFieldsDynamicEnumOptionsFamilyState',
    defaultValue: { options: [], defaultValue: null, callToAction: null },
  });
