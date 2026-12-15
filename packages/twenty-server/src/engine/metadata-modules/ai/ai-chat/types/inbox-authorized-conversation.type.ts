import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';

export type InboxAuthorizedConversation = {
  authContext: UserWorkspaceAuthContext;
  thread: InboxThreadWorkspaceEntity;
};
