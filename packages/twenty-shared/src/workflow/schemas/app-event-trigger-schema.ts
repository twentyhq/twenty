import { z } from 'zod';
import { baseTriggerSchema } from './base-trigger-schema';
import { stepFilterGroupSchema } from './step-filter-group-schema';
import { stepFilterSchema } from './step-filter-schema';

export const workflowAppEventTriggerSchema = baseTriggerSchema.extend({
  type: z.literal('APP_EVENT'),
  settings: z.object({
    eventUniversalIdentifier: z
      .uuid()
      .describe('Universal identifier of the app event that starts the run.'),
    filter: z
      .object({
        stepFilterGroups: z.array(stepFilterGroupSchema),
        stepFilters: z.array(stepFilterSchema),
      })
      .optional()
      .describe(
        'Optional condition evaluated against the event occurrence, whose properties are under {{trigger.properties.propertyName}}. The workflow only runs when the occurrence matches; other occurrences are skipped before a run is created.',
      ),
    outputSchema: z.looseObject({}),
  }),
});
