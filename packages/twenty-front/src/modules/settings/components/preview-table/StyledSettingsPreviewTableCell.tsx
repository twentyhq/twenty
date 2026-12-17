import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

export const StyledSettingsPreviewTableCell = styled.div`
  align-items: center;
  border-inline-end: 1px solid ${themeCssVariables.border.color.light};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
  padding-inline: ${themeCssVariables.spacing[2]};

  &:first-child {
    justify-content: center;
    padding-inline: 0;
  }

  &:last-child {
    border-inline-end: none;
  }
`;
