import { type BrowsingContext } from 'twenty-shared/ai';

export type StreamInboxJobData = {
  threadId: string;
  streamId: string;
  userWorkspaceId: string;
  workspaceId: string;
  browsingContext: BrowsingContext | null;
  modelId?: string;
  existingTurnId: string;
  // absent on a turn that has no message of its own, such as a resume after an answer
  messageId?: string;
};
