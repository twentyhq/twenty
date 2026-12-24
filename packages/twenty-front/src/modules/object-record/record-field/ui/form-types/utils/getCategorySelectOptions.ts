import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { type IconComponent } from 'twenty-ui/icon';
import { type SelectOption } from 'twenty-ui/primitives/input';

export const getCategorySelectOptions = ({
  categories,
  getIcon,
}: {
  categories: FieldMetadataCategoryOption[];
  getIcon: (iconName?: string | null) => IconComponent;
}): SelectOption[] =>
  [...categories]
    .sort((categoryA, categoryB) => categoryA.position - categoryB.position)
    .map((category) => ({
      label: category.label,
      value: category.value,
      Icon: getIcon(category.icon),
    }));
