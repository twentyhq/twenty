import { type App } from '@modelcontextprotocol/ext-apps';
import {
  FRONT_COMPONENT_MCP_APP_SESSION_TOOL_NAME,
  type FrontComponentMcpAppSession,
  MCP_APP_VIEW_ONLY_RESULT_META_KEY,
} from 'twenty-shared/application';
import { CustomError } from 'twenty-shared/utils';
import { z } from 'zod';

import { getCallToolResultText } from '@/mcp-app/utils/getCallToolResultText';

const frontComponentMcpAppSessionSchema = z.object({
  userId: z.string(),
  applicationAccessToken: z.string(),
  applicationVariables: z.record(z.string(), z.string()),
  frontComponentUrl: z.url(),
}) satisfies z.ZodType<FrontComponentMcpAppSession>;

export const requestFrontComponentMcpAppSessionOrThrow = async ({
  app,
  frontComponentId,
}: {
  app: Pick<App, 'callServerTool'>;
  frontComponentId: string;
}): Promise<FrontComponentMcpAppSession> => {
  const result = await app.callServerTool({
    name: FRONT_COMPONENT_MCP_APP_SESSION_TOOL_NAME,
    arguments: { frontComponentId },
  });

  if (result.isError) {
    throw new CustomError(
      getCallToolResultText(result),
      'FRONT_COMPONENT_MCP_APP_SESSION_UNAVAILABLE',
    );
  }

  return frontComponentMcpAppSessionSchema.parse(
    result._meta?.[MCP_APP_VIEW_ONLY_RESULT_META_KEY],
  );
};
