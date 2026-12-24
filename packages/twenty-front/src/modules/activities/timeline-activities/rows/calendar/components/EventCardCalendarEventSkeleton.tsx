import { styled } from '@linaria/react';
import { SKELETON_HEIGHT_SIZES } from 'twenty-ui/primitives/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

import { SkeletonLine } from '@/ui/feedback/skeleton/components/SkeletonLine';

const StyledEventCardCalendarEventSkeleton = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  width: 100%;
`;

const StyledCalendarEventContentSkeleton = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: center;
  width: 100%;
`;

export const EventCardCalendarEventSkeleton = () => (
  <StyledEventCardCalendarEventSkeleton>
    <SkeletonLine
      width={themeCssVariables.spacing[6]}
      height={SKELETON_HEIGHT_SIZES.xl}
    />
    <StyledCalendarEventContentSkeleton>
      <SkeletonLine width="40%" height="1lh" />
      <SkeletonLine width="30%" height="1lh" />
    </StyledCalendarEventContentSkeleton>
  </StyledEventCardCalendarEventSkeleton>
);
