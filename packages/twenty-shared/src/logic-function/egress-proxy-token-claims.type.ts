import { type z } from 'zod';

import { type egressProxyTokenClaimsSchema } from '@/logic-function/internal/egress-proxy-token-claims.schema';

export type EgressProxyTokenClaims = z.infer<
  typeof egressProxyTokenClaimsSchema
>;
