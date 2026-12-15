import { type InboxAssistantParticipation } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-participation.type';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';

export type InboxThreadCreationResult = {
  thread: InboxThreadWorkspaceEntity;
  participation?: InboxAssistantParticipation;
};
