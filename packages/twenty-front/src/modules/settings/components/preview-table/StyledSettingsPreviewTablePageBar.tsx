import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

export const StyledSettingsPreviewTablePageBar = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  box-sizing: border-box;
  display: flex;
  flex-shrink: 0;
  height: ${themeCssVariables.spacing[10]};
  justify-content: space-between;
  padding-inline: ${themeCssVariables.spacing[3]}
    ${themeCssVariables.spacing[2]};
`;
