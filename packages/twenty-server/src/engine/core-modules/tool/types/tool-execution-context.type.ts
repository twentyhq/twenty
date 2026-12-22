import { type ActorMetadata } from 'twenty-shared/types';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type OutboundRequestSource } from 'src/engine/core-modules/secure-http-client/outbound-request-source.type';
import { type CodeExecutionStreamEmitter } from 'src/engine/core-modules/tool/types/code-execution-stream-emitter.type';

export type ToolExecutionContext = {
  workspaceId: string;
  actorMetadata?: ActorMetadata;
  userId?: string;
  userWorkspaceId?: string;
  restrictConnectedAccountsToUserWorkspaceId?: string;
  workspaceMemberId?: string;
  agentId?: string;
  threadId?: string;
  workflowRunId?: string;
  workflowStepId?: string;
  outboundRequestSource?: OutboundRequestSource;
  authContext?: WorkspaceAuthContext;
  onCodeExecutionUpdate?: CodeExecutionStreamEmitter;
};
