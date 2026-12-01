import { InboxThreadAssistantSenderChip } from '@/inbox/components/InboxThreadAssistantSenderChip';
import { InboxThreadChannelChip } from '@/inbox/components/InboxThreadChannelChip';
import { InboxThreadSenderChip } from '@/inbox/components/InboxThreadSenderChip';
import { type CoreRecordReferenceField } from '@/object-record/record-field/ui/types/CoreRecordReferenceField';

export const getInboxThreadCoreRecordReferenceFields = (
  inboxThreadObjectNameSingular: string,
): CoreRecordReferenceField[] => [
  {
    objectNameSingular: inboxThreadObjectNameSingular,
    fieldName: 'channelId',
    coreRecordIdFieldName: 'channelId',
    CoreRecordDisplay: InboxThreadChannelChip,
  },
  {
    objectNameSingular: inboxThreadObjectNameSingular,
    fieldName: 'lastMessageSenderWorkspaceMemberId',
    coreRecordIdFieldName: 'lastMessageSenderWorkspaceMemberId',
    CoreRecordDisplay: InboxThreadSenderChip,
    EmptyCoreRecordDisplay: InboxThreadAssistantSenderChip,
  },
];
