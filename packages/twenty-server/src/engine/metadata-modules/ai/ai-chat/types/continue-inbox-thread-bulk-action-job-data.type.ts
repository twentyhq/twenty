import { type ObjectRecordFilter } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { type InboxSender } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-sender.type';
import { type InboxThreadBulkAction } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-bulk-action.type';

export type ContinueInboxThreadBulkActionJobData = InboxSender & {
  workspaceId: string;
  agentId?: string;
  filter: Partial<ObjectRecordFilter>;
  action: InboxThreadBulkAction;
  after: string;
};
