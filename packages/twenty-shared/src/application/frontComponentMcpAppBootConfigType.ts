import { z } from 'zod';

// Baked into the cached MCP App document, so it must not depend on who reads it
export const frontComponentMcpAppBootConfigSchema = z.object({
  frontComponentId: z.string(),
  apiUrl: z.string(),
  functionsBaseUrl: z.string().optional(),
  workspaceUrl: z.string(),
});

export type FrontComponentMcpAppBootConfig = z.infer<
  typeof frontComponentMcpAppBootConfigSchema
>;
