import { fromJSONSchema, type ZodType } from 'zod';

import { type ProposableFollowUpTool } from 'src/logic-functions/types/proposable-follow-up-tool.type';

export const buildFollowUpToolArgumentsSchema = (
  tool: Pick<ProposableFollowUpTool, 'inputSchema'>,
): ZodType | undefined => {
  try {
    return fromJSONSchema(tool.inputSchema);
  } catch {
    return undefined;
  }
};
