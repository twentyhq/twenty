/* @license Enterprise */
import { z } from 'zod';

export const cloudflareSslDcvDelegationSchema = z.object({
  dcv_delegation_records: z
    .array(
      z.object({
        cname: z.string().optional(),
        cname_target: z.string().optional(),
      }),
    )
    .optional(),
});
