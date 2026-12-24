import { z } from 'zod';

import { firefliesBackfillRequestBodySchema } from 'src/logic-functions/schemas/fireflies-backfill-request-body.schema';

export const firefliesBackfillWorkerPayloadSchema =
  firefliesBackfillRequestBodySchema.extend({
    requestedAtMilliseconds: z.number().int().positive().optional(),
    requeueAttempt: z.number().int().min(0).optional(),
  });
