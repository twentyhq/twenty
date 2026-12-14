import { type ServerCapabilities } from '@modelcontextprotocol/server';
import { SKILLS_EXTENSION_ID } from '@modelcontextprotocol/server/ext/skills';

export const MCP_SERVER_CAPABILITIES = {
  tools: { listChanged: false },
  resources: { listChanged: false },
  prompts: { listChanged: false },
  extensions: { [SKILLS_EXTENSION_ID]: {} },
} as const satisfies ServerCapabilities;
