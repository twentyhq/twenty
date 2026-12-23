import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { useIcons } from 'twenty-ui/icon/provider';
import { type SelectOption } from 'twenty-ui/primitives/input';

export const useFormCategorySelectOptions = (
  categories: FieldMetadataCategoryOption[],
): SelectOption[] => {
  const { getIcon } = useIcons();

  return [...categories]
    .sort((categoryA, categoryB) => categoryA.position - categoryB.position)
    .map((category) => ({
      label: category.label,
      value: category.value,
      Icon: getIcon(category.icon),
    }));
};
