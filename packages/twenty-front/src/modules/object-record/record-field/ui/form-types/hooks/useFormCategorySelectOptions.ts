import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { useIcons } from 'twenty-ui/icon/provider';
import { type SelectOption } from 'twenty-ui/primitives/input';
import { getCategorySelectOptions } from '@/object-record/record-field/ui/form-types/utils/getCategorySelectOptions';

export const useFormCategorySelectOptions = (
  categories: FieldMetadataCategoryOption[],
): SelectOption[] => {
  const { getIcon } = useIcons();

  return getCategorySelectOptions({ categories, getIcon });
};
