import styled from '@emotion/styled';
import { themeCssVariables } from 'twenty-ui/theme';

export const StyledSettingsCardIcon = styled.div`
  align-items: center;
  background-color: ${() => themeCssVariables.background.primary};
  border: 2px solid ${() => themeCssVariables.border.color.light};
  border-radius: ${() => themeCssVariables.border.radius.sm};
  box-sizing: border-box;
  display: flex;
  height: ${() => themeCssVariables.spacing[8]};
  justify-content: center;
  min-width: ${() => themeCssVariables.spacing[8]};
  width: ${() => themeCssVariables.spacing[8]};
`;

export const StyledSettingsCardControlContainer = styled.span`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  margin-left: auto;
`;
