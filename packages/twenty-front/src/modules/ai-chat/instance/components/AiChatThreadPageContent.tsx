import { type ReactNode } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { RecordShowPageContent } from '@/object-record/record-show/components/RecordShowPageContent';
import { type RecordShowPageHeaderTitleMode } from '@/object-record/record-show/types/RecordShowPageHeaderTitleMode';

type AiChatThreadPageContentProps = {
  threadId: string;
  headerActions?: ReactNode;
  headerTitle?: ReactNode;
  headerTitleMode?: RecordShowPageHeaderTitleMode;
};

export const AiChatThreadPageContent = ({
  threadId,
  headerActions,
  headerTitle,
  headerTitleMode = 'record-title',
}: AiChatThreadPageContentProps) => (
  <RecordShowPageContent
    parameters={{
      objectNameSingular: StandardObjectNameSingular.InboxThread,
      objectRecordId: threadId,
    }}
    headerActions={headerActions}
    headerTitle={headerTitle}
    headerTitleMode={headerTitleMode}
    isRecordIdentifierBarHidden
  />
);
