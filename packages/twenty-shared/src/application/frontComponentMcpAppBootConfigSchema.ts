import { z } from 'zod';

// Baked into the cached MCP App document, so it must not depend on who reads it
export const frontComponentMcpAppBootConfigSchema = z.union([
  z.object({ preview: z.literal(true), workspaceUrl: z.string() }),
  z.object({
    frontComponentId: z.string(),
    apiUrl: z.string(),
    functionsBaseUrl: z.string().optional(),
    workspaceUrl: z.string(),
  }),
]);
