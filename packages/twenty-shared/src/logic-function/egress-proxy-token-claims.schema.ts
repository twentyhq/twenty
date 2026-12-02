import { z } from 'zod';

export const egressProxyTokenClaimsSchema = z.object({
  workspaceId: z.string(),
  logicFunctionId: z.string(),
  allowedOutboundHosts: z.array(z.string()).nullable(),
  exp: z.number(),
});
