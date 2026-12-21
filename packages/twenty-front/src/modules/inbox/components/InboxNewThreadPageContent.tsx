import { styled } from '@linaria/react';
import { type ReactNode, useId } from 'react';

import { AI_CHAT_SURFACE } from '@/ai-chat/constants/AiChatSurface';
import { useSelectAiChatThread } from '@/ai-chat/hooks/useSelectAiChatThread';
import { useSelectAiChatThreadFromNewChat } from '@/ai-chat/hooks/useSelectAiChatThreadFromNewChat';
import { AiChatNewThreadPageHeader } from '@/ai-chat/instance/components/AiChatNewThreadPageHeader';
import { AiChatSurfaceView } from '@/ai-chat/instance/components/AiChatSurfaceView';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { useInboxThreadChange } from '@/inbox/hooks/useInboxThreadChange';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledChatContainer = styled.div`
  --ai-chat-content-max-width: 768px;

  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  width: 100%;
`;

type InboxNewThreadPageContentProps = {
  headerIcon?: ReactNode;
  headerActions?: ReactNode;
  showInformationBanner?: boolean;
};

export const InboxNewThreadPageContent = ({
  headerIcon,
  headerActions,
  showInformationBanner = true,
}: InboxNewThreadPageContentProps) => {
  const instanceId = useId();
  const newAiChatThreadId = useAtomStateValue(newAiChatThreadIdState);
  const { selectAiChatThread } = useSelectAiChatThread();
  const { handleThreadChange } = useInboxThreadChange({
    onChatThreadChange: selectAiChatThread,
    shouldReplace: true,
  });
  const { selectAiChatThreadFromNewChat } =
    useSelectAiChatThreadFromNewChat(handleThreadChange);

  return (
    <PageCardLayout
      header={
        <AiChatNewThreadPageHeader
          icon={headerIcon}
          actionButton={headerActions}
        />
      }
      showInformationBanner={showInformationBanner}
    >
      <StyledChatContainer>
        <AiChatSurfaceView
          surface={AI_CHAT_SURFACE.PAGE}
          instanceId={instanceId}
          threadId={newAiChatThreadId}
          onThreadChange={selectAiChatThreadFromNewChat}
        />
      </StyledChatContainer>
    </PageCardLayout>
  );
};
