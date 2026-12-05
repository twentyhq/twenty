import styled from '@emotion/styled';
import { IconTwentyStarFilled } from 'twenty-ui/icon';
import { THEME_COMMON, themeCssVariables } from 'twenty-ui/theme';

type ViewCardRatingProps = {
  value: number;
  maximum: number;
};

const StyledRating = styled.span`
  display: inline-flex;
  gap: ${() => themeCssVariables.spacing['0.5']};
`;

const StyledRatingStar = styled.span<{ $isActive: boolean }>`
  color: ${({ $isActive }) =>
    $isActive
      ? themeCssVariables.font.color.secondary
      : themeCssVariables.background.quaternary};
  display: flex;
`;

export const ViewCardRating = ({ value, maximum }: ViewCardRatingProps) => (
  <StyledRating role="img" aria-label={`${value}/${maximum}`}>
    {Array.from({ length: maximum }, (_, index) => (
      <StyledRatingStar key={index} $isActive={index < value}>
        <IconTwentyStarFilled size={THEME_COMMON.icon.size.sm} />
      </StyledRatingStar>
    ))}
  </StyledRating>
);
