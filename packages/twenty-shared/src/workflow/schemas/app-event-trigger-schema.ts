import { z } from 'zod';
import { baseTriggerSchema } from './base-trigger-schema';

export const workflowAppEventTriggerSchema = baseTriggerSchema.extend({
  type: z.literal('APP_EVENT'),
  settings: z.object({
    eventUniversalIdentifier: z
      .uuid()
      .describe('Universal identifier of the app event that starts the run.'),
    outputSchema: z.looseObject({}),
  }),
});
