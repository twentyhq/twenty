import { z } from 'zod';

import { ANY_PUBLIC_HOST } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/any-public-host.constant';

export const egressProxyTokenClaimsSchema = z.object({
  workspaceId: z.string(),
  logicFunctionId: z.string(),
  allowedOutboundHosts: z.union([
    z.array(z.string()),
    z.literal(ANY_PUBLIC_HOST),
  ]),
  exp: z.number(),
});
