import { styled } from '@linaria/react';
import { type IconComponent, IconX } from 'twenty-ui/icon';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';
import { isDefined } from 'twenty-shared/utils';

const StyledChip = styled.div<{
  variant: SortOrFilterChipVariant;
  hasRemoveButton: boolean;
}>`
  align-items: center;
  background-color: ${({ variant }) => {
    switch (variant) {
      case 'danger':
        return themeCssVariables.background.danger;
      case 'default':
      default:
        return themeCssVariables.background.transparent.lighter;
    }
  }};
  border: 1px solid
    ${({ variant }) => {
      switch (variant) {
        case 'danger':
          return themeCssVariables.border.color.danger;
        case 'default':
        default:
          return themeCssVariables.border.color.medium;
      }
    }};
  border-radius: ${themeCssVariables.border.radius.smRound};
  box-sizing: border-box;
  color: ${({ variant }) => {
    switch (variant) {
      case 'danger':
        return themeCssVariables.color.red;
      case 'default':
      default:
        return themeCssVariables.font.color.primary;
    }
  }};
  column-gap: ${themeCssVariables.spacing[1]};
  corner-shape: round;
  display: flex;
  flex-direction: row;
  flex-shrink: 0;
  font-size: ${themeCssVariables.font.size.sm};
  font-weight: ${themeCssVariables.font.weight.medium};
  height: 24px;
  padding: ${themeCssVariables.spacing[0.5]};
  padding-left: ${themeCssVariables.spacing[1]};
  padding-right: ${({ hasRemoveButton }) =>
    hasRemoveButton
      ? themeCssVariables.spacing[0.5]
      : themeCssVariables.spacing[1]};
  user-select: none;
  white-space: nowrap;
`;

const StyledIcon = styled.div`
  align-items: center;
  display: flex;
`;

const StyledDelete = styled.button<{ variant: SortOrFilterChipVariant }>`
  align-items: center;
  background: none;
  border: none;
  box-sizing: border-box;
  color: ${({ variant }) =>
    variant === 'danger' ? 'inherit' : themeCssVariables.font.color.tertiary};
  corner-shape: round;
  cursor: pointer;
  display: flex;
  font-size: ${themeCssVariables.font.size.sm};
  height: 20px;
  justify-content: center;
  margin: 0;
  padding: 0;
  user-select: none;
  width: 20px;
`;

const StyledLabelKey = styled.div`
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledFilterValue = styled.span`
  font-weight: ${themeCssVariables.font.weight.regular};
`;

const StyledKeyLabelContainer = styled.div`
  display: flex;
`;

export type SortOrFilterChipVariant = 'default' | 'danger';

type SortOrFilterChipProps = {
  labelKey?: string;
  labelValue: string;
  variant?: SortOrFilterChipVariant;
  Icon?: IconComponent;
  onRemove?: () => void;
  testId?: string;
};

export const SortOrFilterChip = ({
  labelKey,
  labelValue,
  variant = 'default',
  Icon,
  onRemove,
  testId,
}: SortOrFilterChipProps) => {
  const theme = useTheme();

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRemove?.();
  };

  return (
    <StyledChip variant={variant} hasRemoveButton={isDefined(onRemove)}>
      {Icon && (
        <StyledIcon>
          <Icon size={theme.icon.size.sm} />
        </StyledIcon>
      )}
      <StyledKeyLabelContainer>
        {labelKey && <StyledLabelKey>{labelKey}</StyledLabelKey>}
        <StyledFilterValue>{labelValue}</StyledFilterValue>
      </StyledKeyLabelContainer>
      {isDefined(onRemove) && (
        <StyledDelete
          variant={variant}
          onClick={handleDeleteClick}
          data-testid={'remove-icon-' + testId}
        >
          <IconX size={theme.icon.size.sm} stroke={theme.icon.stroke.sm} />
        </StyledDelete>
      )}
    </StyledChip>
  );
};
