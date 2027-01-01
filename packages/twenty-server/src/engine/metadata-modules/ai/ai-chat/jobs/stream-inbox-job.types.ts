import type { BrowsingContextType } from 'src/engine/metadata-modules/ai/ai-agent/types/browsing-context.type';

export type StreamInboxJobData = {
  threadId: string;
  streamId: string;
  userWorkspaceId: string;
  workspaceId: string;
  browsingContext: BrowsingContextType | null;
  modelId?: string;
  existingTurnId: string;
  // absent on a turn that has no message of its own, such as a resume after an answer
  messageId?: string;
};
