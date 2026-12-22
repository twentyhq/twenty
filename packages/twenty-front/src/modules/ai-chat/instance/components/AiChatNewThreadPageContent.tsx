import { styled } from '@linaria/react';
import { type ReactNode, useId } from 'react';

import { AiChatCloseButton } from '@/ai-chat/components/AiChatCloseButton';
import { AiChatNewThreadPageHeader } from '@/ai-chat/instance/components/AiChatNewThreadPageHeader';
import { AiChatSurfaceView } from '@/ai-chat/instance/components/AiChatSurfaceView';
import { AI_CHAT_SURFACE } from '@/ai-chat/constants/AiChatSurface';
import { useSelectAiChatThreadFromNewChat } from '@/ai-chat/hooks/useSelectAiChatThreadFromNewChat';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { isSplitViewOpenSelector } from '@/pane-page/states/selectors/isSplitViewOpenSelector';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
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

type AiChatNewThreadPageContentProps = {
  headerIcon?: ReactNode;
  headerActions?: ReactNode;
  isRecordPage?: boolean;
  showInformationBanner?: boolean;
};

export const AiChatNewThreadPageContent = ({
  headerIcon,
  headerActions,
  isRecordPage = false,
  showInformationBanner = true,
}: AiChatNewThreadPageContentProps) => {
  const instanceId = useId();
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const isSplitViewOpen = useAtomStateValue(isSplitViewOpenSelector);
  const isFullPage = !isInSidePanel && !isSplitViewOpen;
  const newAiChatThreadId = useAtomStateValue(newAiChatThreadIdState);
  const { selectAiChatThreadFromNewChat } = useSelectAiChatThreadFromNewChat({
    isRecordPage,
  });

  return (
    <PageCardLayout
      header={
        <AiChatNewThreadPageHeader
          icon={headerIcon}
          actionButton={
            isRecordPage ? isFullPage && <AiChatCloseButton /> : headerActions
          }
        />
      }
      showInformationBanner={showInformationBanner}
    >
      <StyledChatContainer>
        <AiChatSurfaceView
          surface={
            isInSidePanel ? AI_CHAT_SURFACE.SIDE_PANEL : AI_CHAT_SURFACE.PAGE
          }
          instanceId={instanceId}
          threadId={newAiChatThreadId}
          onThreadChange={selectAiChatThreadFromNewChat}
        />
      </StyledChatContainer>
    </PageCardLayout>
  );
};
