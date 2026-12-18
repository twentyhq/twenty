import { z } from 'zod';

import { LAMBDA_SANDBOX_MAX_DIAGNOSTIC_LENGTH } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-max-diagnostic-length.constant';
import { type LambdaSandboxRunOutcome } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-run-outcome.type';

export const lambdaSandboxRunOutcomeSchema: z.ZodType<LambdaSandboxRunOutcome> =
  z.discriminatedUnion('type', [
    z.object({
      type: z.literal('succeeded'),
      result: z
        .unknown()
        .refine((result) => result !== undefined && result !== null),
    }),
    z.object({ type: z.literal('timedOut') }),
    z.object({
      type: z.literal('failed'),
      reason: z.string().max(LAMBDA_SANDBOX_MAX_DIAGNOSTIC_LENGTH),
    }),
  ]);
