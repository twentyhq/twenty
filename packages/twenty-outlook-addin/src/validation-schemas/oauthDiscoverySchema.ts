import { z } from 'zod';

import { isAllowedWorkspaceUrl } from '../utils/isAllowedWorkspaceUrl';

// Endpoints end up in window.location, so only HTTPS (or HTTP on loopback) is accepted
const endpointSchema = z
  .string()
  .url()
  .refine((value) => isAllowedWorkspaceUrl(new URL(value)));

export const oauthDiscoverySchema = z.object({
  issuer: z.string().min(1),
  authorization_endpoint: endpointSchema,
  token_endpoint: endpointSchema,
  registration_endpoint: endpointSchema,
  revocation_endpoint: endpointSchema.optional(),
  authorization_response_iss_parameter_supported: z.boolean().optional(),
});
