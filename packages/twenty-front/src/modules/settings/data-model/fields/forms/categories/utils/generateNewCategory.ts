import { v4 } from 'uuid';

import { computeOptionValueFromLabel } from '@/object-metadata/utils/computeOptionValueFromLabel';
import { generateNewSelectOptionLabel } from '@/settings/data-model/fields/forms/select/utils/generateNewSelectOptionLabel';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';

const DEFAULT_CATEGORY_ICON = 'IconTag';

export const generateNewCategory = ({
  categories,
  label,
  icon = DEFAULT_CATEGORY_ICON,
}: {
  categories: FieldMetadataCategoryOption[];
  label?: string;
  icon?: string;
}): FieldMetadataCategoryOption => {
  const newCategoryLabel = label ?? generateNewSelectOptionLabel(categories);

  return {
    id: v4(),
    label: newCategoryLabel,
    value: computeOptionValueFromLabel(newCategoryLabel),
    icon,
    position: categories.length,
  };
};
