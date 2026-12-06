import { type FrontComponentModule } from '@/types/FrontComponentModule';

// MCP App hosts refuse blob: scripts, so the server rewrites the component's imports to its own URLs
export const importFrontComponentModule = async (
  frontComponentUrl: string,
): Promise<FrontComponentModule> =>
  /* @vite-ignore */
  await import(frontComponentUrl);
