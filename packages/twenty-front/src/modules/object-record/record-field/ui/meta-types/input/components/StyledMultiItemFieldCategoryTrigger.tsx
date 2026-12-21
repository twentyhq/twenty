import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

// Starts the icon where the listed items show theirs; the separator sets it apart from a phone's number
export const StyledMultiItemFieldCategoryTrigger = styled.button<{
  hasSeparator: boolean;
}>`
  align-items: center;
  align-self: stretch;
  background: none;
  border: 0;
  border-inline-end: ${({ hasSeparator }) =>
    hasSeparator
      ? `1px solid ${themeCssVariables.border.color.medium}`
      : 'none'};
  border-radius: ${({ hasSeparator }) =>
    hasSeparator ? '0' : themeCssVariables.border.radius.sm};
  cursor: pointer;
  display: inline-flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[2]};
  padding-block: 0;
  padding-inline: ${({ hasSeparator }) =>
    hasSeparator
      ? `${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]}`
      : themeCssVariables.spacing[1]};
  user-select: none;

  &:hover {
    background: ${themeCssVariables.background.transparent.light};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: -2px;
  }
`;
