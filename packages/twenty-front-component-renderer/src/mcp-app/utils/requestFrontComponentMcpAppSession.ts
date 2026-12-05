import { type App } from '@modelcontextprotocol/ext-apps';
import {
  FRONT_COMPONENT_MCP_APP_SESSION_TOOL_NAME,
  type FrontComponentMcpAppSession,
} from 'twenty-shared/application';
import { CustomError } from 'twenty-shared/utils';
import { z } from 'zod';

import { getCallToolResultText } from '@/mcp-app/utils/getCallToolResultText';

const frontComponentMcpAppSessionSchema = z.object({
  userId: z.string(),
  applicationAccessToken: z.string(),
  applicationVariables: z.record(z.string(), z.string()),
}) satisfies z.ZodType<FrontComponentMcpAppSession>;

export const requestFrontComponentMcpAppSession = async ({
  app,
  frontComponentId,
}: {
  app: App;
  frontComponentId: string;
}): Promise<FrontComponentMcpAppSession> => {
  const result = await app.callServerTool({
    name: FRONT_COMPONENT_MCP_APP_SESSION_TOOL_NAME,
    arguments: { frontComponentId },
  });

  if (result.isError === true) {
    throw new CustomError(
      getCallToolResultText(result),
      'FRONT_COMPONENT_MCP_APP_SESSION_UNAVAILABLE',
    );
  }

  return frontComponentMcpAppSessionSchema.parse(result.structuredContent);
};
