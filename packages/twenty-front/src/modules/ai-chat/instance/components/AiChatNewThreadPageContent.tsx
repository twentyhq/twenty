import { styled } from '@linaria/react';
import { useId } from 'react';
import { MOBILE_VIEWPORT } from 'twenty-ui/theme';

import { AiChatNewThreadPageHeader } from '@/ai-chat/instance/components/AiChatNewThreadPageHeader';
import { AiChatSurfaceView } from '@/ai-chat/instance/components/AiChatSurfaceView';
import { AI_CHAT_SURFACE } from '@/ai-chat/constants/AiChatSurface';
import { useSelectAiChatThreadFromNewChat } from '@/ai-chat/hooks/useSelectAiChatThreadFromNewChat';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { MOBILE_NAVIGATION_BAR_CLEARANCE } from '@/navigation/constants/MobileNavigationBarClearance';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledChatContainer = styled.div`
  --ai-chat-content-max-width: 768px;

  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  width: 100%;

  @media (max-width: ${MOBILE_VIEWPORT}px) {
    padding-bottom: ${MOBILE_NAVIGATION_BAR_CLEARANCE};
  }
`;

type AiChatNewThreadPageContentProps = {
  showInformationBanner?: boolean;
};

export const AiChatNewThreadPageContent = ({
  showInformationBanner = true,
}: AiChatNewThreadPageContentProps) => {
  const instanceId = useId();
  const newAiChatThreadId = useAtomStateValue(newAiChatThreadIdState);
  const { selectAiChatThreadFromNewChat } = useSelectAiChatThreadFromNewChat();

  return (
    <PageCardLayout
      header={<AiChatNewThreadPageHeader />}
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
