import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

import { SkeletonLine } from '@/ui/feedback/skeleton/components/SkeletonLine';

const StyledEventCardMessageSkeleton = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
  width: 100%;
`;

const StyledEmailTopSkeleton = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledEmailParticipantsSkeleton = styled.div`
  font-size: ${themeCssVariables.font.size.sm};
`;

export const EventCardMessageSkeleton = () => (
  <StyledEventCardMessageSkeleton>
    <StyledEmailTopSkeleton>
      <SkeletonLine width="45%" height="1lh" />
      <StyledEmailParticipantsSkeleton>
        <SkeletonLine width="65%" height="1lh" />
      </StyledEmailParticipantsSkeleton>
    </StyledEmailTopSkeleton>
    <SkeletonLine width="90%" height="1lh" />
  </StyledEventCardMessageSkeleton>
);
