import { z } from 'zod';

export const firefliesWebhookEventJobPayloadSchema = z.object({
  meetingId: z.string().min(1),
  field: z.enum(['transcript', 'summary']),
  requeueAttempt: z.number().int().min(0).optional(),
});
