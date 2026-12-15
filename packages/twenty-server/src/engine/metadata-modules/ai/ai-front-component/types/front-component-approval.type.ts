import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';

export type FrontComponentApproval =
  | { type: 'mcpReview' }
  | ({ type: 'chat' } & Pick<ToolContext, 'threadId' | 'approvedToolName'>);
