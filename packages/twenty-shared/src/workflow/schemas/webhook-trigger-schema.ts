import { z } from 'zod';
import { baseTriggerSchema } from './base-trigger-schema';

export const workflowWebhookTriggerSchema = baseTriggerSchema.extend({
  type: z.literal('WEBHOOK'),
  settings: z.discriminatedUnion('httpMethod', [
    z.strictObject({
      outputSchema: z.looseObject({}),
      httpMethod: z.literal('GET'),
      authentication: z.literal('API_KEY').nullable(),
    }),
    z.strictObject({
      outputSchema: z.looseObject({}),
      expectedOutputSchema: z.looseObject({}).optional(),
      httpMethod: z.literal('POST'),
      expectedBody: z.looseObject({}),
      authentication: z.literal('API_KEY').nullable(),
    }),
  ]),
});
