import styled from '@emotion/styled';
import { type IconComponent } from 'twenty-ui/icon';
import { THEME_COMMON, themeCssVariables } from 'twenty-ui/theme';

const StyledIconContainer = styled.div`
  align-items: center;
  background-color: ${() => themeCssVariables.background.primary};
  border: 2px solid ${() => themeCssVariables.border.color.light};
  border-radius: ${() => themeCssVariables.border.radius.sm};
  box-sizing: border-box;
  color: ${() => themeCssVariables.IllustrationIcon.color.gray};
  display: flex;
  height: ${() => themeCssVariables.spacing[8]};
  justify-content: center;
  min-width: ${() => themeCssVariables.spacing[8]};
  width: ${() => themeCssVariables.spacing[8]};

  svg {
    transform: rotate(-4deg);
  }
`;

type SettingsCardIconProps = {
  Icon: IconComponent;
};

export const SettingsCardIcon = ({ Icon }: SettingsCardIconProps) => (
  <StyledIconContainer>
    <Icon
      size={THEME_COMMON.icon.size.lg}
      stroke={THEME_COMMON.icon.stroke.md}
    />
  </StyledIconContainer>
);
