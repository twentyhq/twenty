import { z } from 'zod';
import { baseTriggerSchema } from './base-trigger-schema';

export const workflowAppEventTriggerSchema = baseTriggerSchema.extend({
  type: z.literal('APP_EVENT'),
  settings: z.object({
    eventUniversalIdentifier: z
      .uuid()
      .describe('Universal identifier of the app event that starts the run.'),
    input: z
      .record(z.string(), z.string())
      .optional()
      .describe(
        'Optional values keyed by event property name. The workflow only runs for occurrences whose properties equal them; other occurrences are skipped before a run is created.',
      ),
    outputSchema: z.looseObject({}),
  }),
});
