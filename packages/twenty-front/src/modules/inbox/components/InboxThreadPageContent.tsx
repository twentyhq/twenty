import { AiChatThreadPageContent } from '@/ai-chat/instance/components/AiChatThreadPageContent';
import { aiChatThreadIsDirectMessageFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadIsDirectMessageFamilySelector';
import { InboxDirectMessageTitle } from '@/inbox/components/InboxDirectMessageTitle';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

type InboxThreadPageContentProps = {
  threadId: string;
};

export const InboxThreadPageContent = ({
  threadId,
}: InboxThreadPageContentProps) => {
  const isDirectMessage = useAtomFamilySelectorValue(
    aiChatThreadIsDirectMessageFamilySelector,
    threadId,
  );

  return (
    <AiChatThreadPageContent
      threadId={threadId}
      headerTitleMode={isDirectMessage ? 'record-title' : 'breadcrumb'}
      headerTitle={
        isDirectMessage ? (
          <InboxDirectMessageTitle threadId={threadId} />
        ) : undefined
      }
    />
  );
};
