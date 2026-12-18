import { isDefined } from 'twenty-shared/utils';
import { ColoredIcon } from 'twenty-ui/components/data-display';
import { type IconComponent } from 'twenty-ui/icon';
import { type ThemeColor, useTheme } from 'twenty-ui/theme';

type SelectOptionIconProps = {
  Icon?: IconComponent | null;
  color?: ThemeColor | null;
};

export const SelectOptionIcon = ({ Icon, color }: SelectOptionIconProps) => {
  const theme = useTheme();

  if (!isDefined(Icon)) {
    return null;
  }

  if (isDefined(color)) {
    return (
      <ColoredIcon Icon={Icon} color={color} stroke={theme.icon.stroke.sm} />
    );
  }

  return <Icon size={theme.icon.size.md} stroke={theme.icon.stroke.sm} />;
};
