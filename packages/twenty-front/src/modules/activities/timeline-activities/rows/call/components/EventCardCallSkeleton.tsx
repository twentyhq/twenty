import { styled } from '@linaria/react';
import { SKELETON_HEIGHT_SIZES } from 'twenty-ui/primitives/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

import { SkeletonLine } from '@/ui/feedback/skeleton/components/SkeletonLine';

const StyledEventCardCallSkeleton = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  width: 100%;
`;

const StyledCallContentSkeleton = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  width: 100%;
`;

export const EventCardCallSkeleton = () => (
  <StyledEventCardCallSkeleton>
    <SkeletonLine
      width={SKELETON_HEIGHT_SIZES.l}
      height={SKELETON_HEIGHT_SIZES.l}
    />
    <StyledCallContentSkeleton>
      <SkeletonLine width="30%" height="1lh" />
      <SkeletonLine width="60%" height="1lh" />
    </StyledCallContentSkeleton>
  </StyledEventCardCallSkeleton>
);
