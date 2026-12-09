import { type WorkflowCodeFieldsDynamicEnumCallToAction } from '@/workflow/workflow-steps/workflow-actions/code-action/types/WorkflowCodeFieldsDynamicEnumCallToAction';
import { z } from 'zod';

const workflowCodeFieldsDynamicEnumCallToActionSchema = z.object({
  label: z.string().min(1),
  icon: z.string().min(1).optional().catch(undefined),
  // App code must not send the member off Twenty: "//host" and "/\host" resolve to another origin
  target: z.string().regex(/^\/(?![/\\])/),
});

export const parseWorkflowCodeFieldsDynamicEnumCallToAction = (
  callToAction: unknown,
): WorkflowCodeFieldsDynamicEnumCallToAction | null =>
  workflowCodeFieldsDynamicEnumCallToActionSchema.safeParse(callToAction)
    .data ?? null;
