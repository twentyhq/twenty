import { ExpansionChevron } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

type NavigationMenuItemFolderChevronProps = {
  isOpen: boolean;
};

export const NavigationMenuItemFolderChevron = ({
  isOpen,
}: NavigationMenuItemFolderChevronProps) => {
  const theme = useTheme();

  return (
    <ExpansionChevron
      isExpanded={isOpen}
      variant="disclosure"
      size={theme.icon.size.sm}
      stroke={theme.icon.stroke.sm}
      color={themeCssVariables.font.color.tertiary}
    />
  );
};
