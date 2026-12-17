import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconTag } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { useTheme } from 'twenty-ui/theme';

type MultiItemFieldCategoryTriggerIconProps = {
  category?: FieldMetadataCategoryOption;
};

export const MultiItemFieldCategoryTriggerIcon = ({
  category,
}: MultiItemFieldCategoryTriggerIconProps) => {
  const theme = useTheme();
  const { getIcon } = useIcons();

  const CategoryIcon = isDefined(category) ? getIcon(category.icon) : IconTag;

  return (
    <CategoryIcon
      aria-hidden
      size={theme.icon.size.md}
      stroke={theme.icon.stroke.sm}
      color={
        isDefined(category)
          ? theme.font.color.primary
          : theme.font.color.tertiary
      }
    />
  );
};
