import { z } from 'zod';

export const egressProxyTokenClaimsSchema = z.object({
  workspaceId: z.string(),
  logicFunctionId: z.string(),
  allowedOutboundHosts: z.array(z.string()),
  allowsAnyPublicHost: z.literal(true).optional(),
  exp: z.number(),
});
