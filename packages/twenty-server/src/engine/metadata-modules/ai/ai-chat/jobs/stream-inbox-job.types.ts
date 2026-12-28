import type { ExtendedUIMessage } from 'twenty-shared/ai';

import type { BrowsingContextType } from 'src/engine/metadata-modules/ai/ai-agent/types/browsing-context.type';

export type StreamInboxJobData = {
  threadId: string;
  streamId: string;
  userWorkspaceId: string;
  workspaceId: string;
  // The four below are no longer read: the turn loads them itself. Still sent for workers on the previous release
  messages: ExtendedUIMessage[];
  lastUserMessageText: string;
  hasTitle: boolean;
  conversationSizeTokens: number;
  browsingContext: BrowsingContextType | null;
  modelId?: string;
  existingTurnId: string;
  // absent on a turn that has no message of its own, such as a resume after an answer
  messageId?: string;
};
