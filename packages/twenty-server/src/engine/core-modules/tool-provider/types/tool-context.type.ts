import { type ActorMetadata } from 'twenty-shared/types';
import { type APP_LOCALES } from 'twenty-shared/translations';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type CodeExecutionStreamEmitter } from 'src/engine/core-modules/tool/types/code-execution-stream-emitter.type';
import { type DestructiveCallPolicy } from 'src/engine/core-modules/tool-provider/types/destructive-call-policy.type';
import { type ExplicitObjectGrants } from 'src/engine/core-modules/tool-provider/interfaces/explicit-object-grants.type';

export type ToolContext = {
  resolveExecutionContext?: () => Promise<ToolContext>;
  workspaceId: string;
  approvedToolName?: string;
  destructiveCallPolicy?: DestructiveCallPolicy;
  authContext?: WorkspaceAuthContext;
  application?: FlatApplication;
  actorMetadata?: ActorMetadata;
  userId?: string;
  userWorkspaceId?: string;
  agentId?: string;
  threadId?: string;
  locale?: keyof typeof APP_LOCALES;
  onCodeExecutionUpdate?: CodeExecutionStreamEmitter;
  explicitObjectGrants?: ExplicitObjectGrants;
  // Tools this surface never offers or runs, whatever the role allows
  excludedToolNames?: ReadonlySet<string>;
  // The host of an external MCP client confirms destructive calls before sending them
  isMcpClientCall?: boolean;
};
