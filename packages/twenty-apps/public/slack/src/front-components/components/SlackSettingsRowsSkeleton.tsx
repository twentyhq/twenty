import styled from '@emotion/styled';
import { Skeleton, SKELETON_HEIGHT_SIZES } from 'twenty-ui/primitives/feedback';
import { isDefined } from 'twenty-sdk/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const SKELETON_ROW_COUNT = 5;

const StyledRows = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[2]};
`;

type SlackSettingsRowsSkeletonProps = {
  loadingLabel?: string;
};

export const SlackSettingsRowsSkeleton = ({
  loadingLabel,
}: SlackSettingsRowsSkeletonProps) => (
  <StyledRows
    aria-busy={isDefined(loadingLabel) ? true : undefined}
    aria-label={loadingLabel}
  >
    {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
      <Skeleton key={index} layout="block" height={SKELETON_HEIGHT_SIZES.l} />
    ))}
  </StyledRows>
);
