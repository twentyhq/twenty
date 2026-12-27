import { z } from 'zod';
import { baseWorkflowActionSettingsSchema } from './base-workflow-action-settings-schema';
import { stepFilterGroupSchema } from './step-filter-group-schema';
import { stepFilterSchema } from './step-filter-schema';

export const workflowFilterActionSettingsSchema =
  baseWorkflowActionSettingsSchema.extend({
    input: z
      .strictObject({
        stepFilterGroups: z.array(stepFilterGroupSchema),
        stepFilters: z.array(stepFilterSchema),
      })
      .describe(
        'Conditions the run must meet to go past this step. When they do not match, the steps after it do not run, and no error is raised.',
      ),
  });
