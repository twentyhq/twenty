import { type z } from 'zod';

import { type egressProxyTokenClaimsSchema } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/zod-schemas/egress-proxy-token-claims.zod-schema';

export type EgressProxyTokenClaims = z.infer<
  typeof egressProxyTokenClaimsSchema
>;
