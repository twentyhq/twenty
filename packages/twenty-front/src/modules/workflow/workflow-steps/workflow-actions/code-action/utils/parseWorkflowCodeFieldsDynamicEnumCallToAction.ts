import { type WorkflowCodeFieldsDynamicEnumCallToAction } from '@/workflow/workflow-steps/workflow-actions/code-action/types/WorkflowCodeFieldsDynamicEnumCallToAction';
import { isSafeInternalPath } from 'twenty-shared/utils';
import { z } from 'zod';

const workflowCodeFieldsDynamicEnumCallToActionSchema = z.object({
  label: z.string().min(1),
  icon: z.string().min(1).optional(),
  target: z.string().startsWith('/').refine(isSafeInternalPath),
});

export const parseWorkflowCodeFieldsDynamicEnumCallToAction = (
  callToAction: unknown,
): WorkflowCodeFieldsDynamicEnumCallToAction | null =>
  workflowCodeFieldsDynamicEnumCallToActionSchema.safeParse(callToAction)
    .data ?? null;
