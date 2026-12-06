import { z } from 'zod';

// Fetched by the view through an app-only tool, so it can carry the reader's credentials
export const frontComponentMcpAppSessionSchema = z.object({
  userId: z.string(),
  applicationAccessToken: z.string(),
  applicationVariables: z.record(z.string(), z.string()),
  frontComponentUrl: z.url(),
});

export type FrontComponentMcpAppSession = z.infer<
  typeof frontComponentMcpAppSessionSchema
>;
