import { SkeletonLine } from '@/ui/feedback/skeleton/components/SkeletonLine';
import { StyledChatContentContainer } from '@/ai-chat/components/StyledChatContentContainer';
import { styled } from '@linaria/react';

import { themeCssVariables } from 'twenty-ui/theme';

const StyledSkeletonContainer = styled(StyledChatContentContainer)`
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: ${themeCssVariables.spacing[3]};
`;

export const ChatSkeletonLoader = () => {
  return (
    <StyledSkeletonContainer>
      <SkeletonLine
        height={20}
        borderRadius={themeCssVariables.border.radius.mdRound}
      />
    </StyledSkeletonContainer>
  );
};
