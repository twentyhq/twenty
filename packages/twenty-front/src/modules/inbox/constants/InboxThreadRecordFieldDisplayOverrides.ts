import { StandardObjectNameSingular } from 'twenty-shared/types';

import { InboxThreadLastMessageFieldDisplay } from '@/inbox/components/InboxThreadLastMessageFieldDisplay';
import { type RecordFieldDisplayOverride } from '@/object-record/record-field/ui/types/RecordFieldDisplayOverride';

export const INBOX_THREAD_RECORD_FIELD_DISPLAY_OVERRIDES: RecordFieldDisplayOverride[] =
  [
    {
      objectNameSingular: StandardObjectNameSingular.InboxThread,
      fieldName: 'lastMessageText',
      additionalRecordGqlFields: { lastMessageSenderWorkspaceMemberId: true },
      FieldDisplayOverride: InboxThreadLastMessageFieldDisplay,
    },
  ];
