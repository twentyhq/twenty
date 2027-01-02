import { styled } from '@linaria/react';
import { type IconComponent } from 'twenty-ui/icon';
import { useTheme } from 'twenty-ui/theme';

type SettingsOptionIconCustomizerProps = {
  Icon: IconComponent;
};

const StyledIconCustomizer = styled.div`
  align-items: center;
  display: inline-flex;
  justify-content: center;
  transform: rotate(-4deg);
`;

export const SettingsOptionIconCustomizer = ({
  Icon,
}: SettingsOptionIconCustomizerProps) => {
  const theme = useTheme();

  return (
    <StyledIconCustomizer>
      <Icon
        size={theme.icon.size.lg}
        color={theme.IllustrationIcon.color.gray}
        stroke={theme.icon.stroke.md}
      />
    </StyledIconCustomizer>
  );
};
