import { z } from 'zod';
import { baseWorkflowActionSettingsSchema } from './base-workflow-action-settings-schema';
import { stepFilterGroupSchema } from './step-filter-group-schema';
import { stepFilterSchema } from './step-filter-schema';

export const stepIfElseBranchSchema = z.strictObject({
  id: z.string(),
  nextStepIds: z
    .array(z.string())
    .describe('Steps that run when this branch is taken.'),
  filterGroupId: z
    .string()
    .optional()
    .describe(
      'Root group in stepFilterGroups that this branch tests. Leave it out on the else branch, which always matches.',
    ),
});

export const workflowIfElseActionSettingsSchema =
  baseWorkflowActionSettingsSchema.extend({
    input: z.strictObject({
      stepFilterGroups: z.array(stepFilterGroupSchema),
      stepFilters: z.array(stepFilterSchema),
      branches: z
        .array(stepIfElseBranchSchema)
        .describe(
          'Tried in order: the first branch that matches is taken. Put the else branch last, since no branch after it is ever taken. A run where no branch matches fails.',
        ),
    }),
  });
