import { useContext } from 'react';

import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { aiChatThreadIsStreamingFamilySelector } from '@/ai-chat/states/selectors/aiChatThreadIsStreamingFamilySelector';
import { getAiChatThreadPreviewText } from '@/ai-chat/threads/utils/getAiChatThreadPreviewText';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { InboxThreadAssistantTypingIndicator } from '@/inbox/components/InboxThreadAssistantTypingIndicator';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { TextDisplay } from '@/ui/field/display/components/TextDisplay/TextDisplay';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const InboxThreadLastMessageFieldDisplay = () => {
  const { recordId, displayedMaxRows } = useContext(FieldContext);

  const recordStore = useAtomFamilyStateValue(recordStoreFamilyState, recordId);
  const { displayName: assistantDisplayName } = useAiChatAssistantProfile();
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );
  const isAssistantReplying = useAtomFamilySelectorValue(
    aiChatThreadIsStreamingFamilySelector,
    { threadId: recordId },
  );

  if (isAssistantReplying) {
    return <InboxThreadAssistantTypingIndicator />;
  }

  const lastMessagePreviewText = getAiChatThreadPreviewText({
    thread: {
      lastMessageText: recordStore?.lastMessageText,
      lastMessageSenderWorkspaceMemberId:
        recordStore?.lastMessageSenderWorkspaceMemberId,
    },
    workspaceMembers: currentWorkspaceMembers,
    currentWorkspaceMemberId: currentWorkspaceMember?.id,
    assistantDisplayName,
  });

  return (
    <TextDisplay
      text={lastMessagePreviewText ?? ''}
      displayedMaxRows={displayedMaxRows}
    />
  );
};
