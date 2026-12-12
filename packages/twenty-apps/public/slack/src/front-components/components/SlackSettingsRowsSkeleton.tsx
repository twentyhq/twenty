import styled from '@emotion/styled';
import { Skeleton, SKELETON_HEIGHT_SIZES } from 'twenty-ui/primitives/feedback';
import { themeCssVariables } from 'twenty-ui/theme';

const SKELETON_ROW_COUNT = 5;

const StyledRows = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[2]};
`;

export const SlackSettingsRowsSkeleton = () => (
  <StyledRows>
    {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
      <Skeleton key={index} layout="block" height={SKELETON_HEIGHT_SIZES.l} />
    ))}
  </StyledRows>
);
