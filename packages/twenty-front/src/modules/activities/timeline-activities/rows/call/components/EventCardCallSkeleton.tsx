import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Skeleton, SKELETON_HEIGHT_SIZES } from 'twenty-ui/primitives/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledEventCardCallSkeleton = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  width: 100%;
`;

const StyledCallContentSkeleton = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

export const EventCardCallSkeleton = () => {
  const { t } = useLingui();

  return (
    <StyledEventCardCallSkeleton
      role="status"
      aria-label={t`Loading call`}
      aria-busy
    >
      <Skeleton
        width={SKELETON_HEIGHT_SIZES.l}
        height={SKELETON_HEIGHT_SIZES.l}
      />
      <StyledCallContentSkeleton>
        <Skeleton width="30%" height="1lh" />
        <Skeleton width="60%" height="1lh" />
      </StyledCallContentSkeleton>
    </StyledEventCardCallSkeleton>
  );
};
