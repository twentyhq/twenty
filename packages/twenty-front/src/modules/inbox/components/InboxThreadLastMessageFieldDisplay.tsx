import { styled } from '@linaria/react';
import { useContext } from 'react';
import { isNonEmptyString } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { useAiChatAssistantProfile } from '@/ai-chat/hooks/useAiChatAssistantProfile';
import { aiChatThreadIsStreamingFamilySelector } from '@/ai-chat/states/selectors/aiChatThreadIsStreamingFamilySelector';
import { getAiChatThreadPreviewText } from '@/ai-chat/threads/utils/getAiChatThreadPreviewText';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { InboxThreadAssistantTypingIndicator } from '@/inbox/components/InboxThreadAssistantTypingIndicator';
import { InboxThreadSenderAvatar } from '@/inbox/components/InboxThreadSenderAvatar';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { TextDisplay } from '@/ui/field/display/components/TextDisplay/TextDisplay';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledContainer = styled.div`
  align-items: flex-start;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledSenderAvatarContainer = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  height: ${themeCssVariables.spacing[5]};
`;

const StyledTextContainer = styled.div`
  min-width: 0;
`;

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

  if (!isNonEmptyString(lastMessagePreviewText)) {
    return <TextDisplay text="" displayedMaxRows={displayedMaxRows} />;
  }

  return (
    <StyledContainer>
      <StyledSenderAvatarContainer>
        <InboxThreadSenderAvatar
          senderWorkspaceMemberId={
            recordStore?.lastMessageSenderWorkspaceMemberId
          }
        />
      </StyledSenderAvatarContainer>
      <StyledTextContainer>
        <TextDisplay
          text={lastMessagePreviewText}
          displayedMaxRows={displayedMaxRows}
        />
      </StyledTextContainer>
    </StyledContainer>
  );
};
