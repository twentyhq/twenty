import { type ActorMetadata } from 'twenty-shared/types';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type AgentConversationViewer } from 'src/engine/metadata-modules/ai/ai-history/types/agent-conversation-viewer.type';
import { type BrowsingContextType } from 'src/engine/metadata-modules/ai/ai-agent/types/browsing-context.type';

// How a run acts, which its caller derives on each segment instead of the engine storing it
export type AgentRunExecutionContext = {
  authContext: WorkspaceAuthContext;
  actorMetadata?: ActorMetadata;
  // who the run's turns are recorded as sent by
  turnCreatedBy: ActorMetadata;
  userWorkspaceId: string | null;
  conversationViewer?: AgentConversationViewer;
  // what the member looks at as they write, which only the turn their message starts has
  browsingContext?: BrowsingContextType | null;
};
