import { StandardObjectNameSingular } from 'twenty-shared/types';

import { InboxThreadAssistantSenderChip } from '@/inbox/components/InboxThreadAssistantSenderChip';
import { InboxThreadChannelChip } from '@/inbox/components/InboxThreadChannelChip';
import { InboxThreadLastMessage } from '@/inbox/components/InboxThreadLastMessage';
import { InboxThreadSenderChip } from '@/inbox/components/InboxThreadSenderChip';
import { type CoreRecordReferenceField } from '@/object-record/record-field/ui/types/CoreRecordReferenceField';

export const INBOX_THREAD_CORE_RECORD_REFERENCE_FIELDS: CoreRecordReferenceField[] =
  [
    {
      objectNameSingular: StandardObjectNameSingular.InboxThread,
      fieldName: 'channelId',
      coreRecordIdFieldName: 'channelId',
      CoreRecordDisplay: InboxThreadChannelChip,
    },
    {
      objectNameSingular: StandardObjectNameSingular.InboxThread,
      fieldName: 'lastMessageSenderWorkspaceMemberId',
      coreRecordIdFieldName: 'lastMessageSenderWorkspaceMemberId',
      CoreRecordDisplay: InboxThreadSenderChip,
      EmptyCoreRecordDisplay: InboxThreadAssistantSenderChip,
    },
    {
      objectNameSingular: StandardObjectNameSingular.InboxThread,
      fieldName: 'lastMessageText',
      coreRecordIdFieldName: 'lastMessageSenderWorkspaceMemberId',
      displayType: 'text',
      CoreRecordDisplay: InboxThreadLastMessage,
    },
  ];
