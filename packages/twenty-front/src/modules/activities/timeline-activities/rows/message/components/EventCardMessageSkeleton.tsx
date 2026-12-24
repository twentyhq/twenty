import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Skeleton } from 'twenty-ui/primitives/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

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

export const EventCardMessageSkeleton = () => {
  const { t } = useLingui();

  return (
    <StyledEventCardMessageSkeleton
      role="status"
      aria-label={t`Loading email`}
      aria-busy
    >
      <StyledEmailTopSkeleton>
        <Skeleton width="45%" height="1lh" />
        <StyledEmailParticipantsSkeleton>
          <Skeleton width="65%" height="1lh" />
        </StyledEmailParticipantsSkeleton>
      </StyledEmailTopSkeleton>
      <Skeleton width="90%" height="1lh" />
    </StyledEventCardMessageSkeleton>
  );
};
