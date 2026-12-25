import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Skeleton, SKELETON_HEIGHT_SIZES } from 'twenty-ui/primitives/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledEventCardCalendarEventSkeleton = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  width: 100%;
`;

const StyledCalendarEventContentSkeleton = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: center;
`;

export const EventCardCalendarEventSkeleton = () => {
  const { t } = useLingui();

  return (
    <StyledEventCardCalendarEventSkeleton
      role="status"
      aria-label={t`Loading calendar event`}
      aria-busy
    >
      <Skeleton
        width={themeCssVariables.spacing[6]}
        height={SKELETON_HEIGHT_SIZES.xl}
      />
      <StyledCalendarEventContentSkeleton>
        <Skeleton width="40%" height="1lh" />
        <Skeleton width="30%" height="1lh" />
      </StyledCalendarEventContentSkeleton>
    </StyledEventCardCalendarEventSkeleton>
  );
};
