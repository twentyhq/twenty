import { z } from 'zod';

import { FIREFLIES_CALL_RECORDING_FIELDS } from 'src/logic-functions/constants/fireflies-call-recording-fields.constant';

export const firefliesWebhookEventJobPayloadSchema = z.object({
  meetingId: z.string().min(1),
  field: z.enum(FIREFLIES_CALL_RECORDING_FIELDS),
  requeueAttempt: z.number().int().min(0).optional(),
});
