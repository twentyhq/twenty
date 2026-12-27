import { z } from 'zod';
import { baseTriggerSchema } from './base-trigger-schema';

export const workflowCronTriggerSchema = baseTriggerSchema.extend({
  type: z.literal('CRON'),
  settings: z
    .discriminatedUnion('type', [
      z.strictObject({
        type: z.literal('DAYS'),
        schedule: z.strictObject({
          day: z.number().min(1),
          hour: z.number().min(0).max(23),
          minute: z.number().min(0).max(59),
        }),
        outputSchema: z.looseObject({}),
      }),
      z.strictObject({
        type: z.literal('HOURS'),
        schedule: z.strictObject({
          hour: z.number().min(1),
          minute: z.number().min(0).max(59),
        }),
        outputSchema: z.looseObject({}),
      }),
      z.strictObject({
        type: z.literal('MINUTES'),
        schedule: z.strictObject({ minute: z.number().min(1).max(60) }),
        outputSchema: z.looseObject({}),
      }),
      z.strictObject({
        type: z.literal('CUSTOM'),
        pattern: z.string(),
        outputSchema: z.looseObject({}),
      }),
    ])
    .describe(
      'When the workflow runs. Hours, minutes and cron patterns are in UTC and there is no time zone setting: convert the time the user means from their time zone, and tell them the time you scheduled in their time zone.',
    ),
});
