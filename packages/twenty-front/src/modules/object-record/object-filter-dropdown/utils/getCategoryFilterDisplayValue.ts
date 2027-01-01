import { plural } from '@lingui/core/macro';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';

const MAX_CATEGORY_LABELS_TO_DISPLAY = 3;

export const getCategoryFilterDisplayValue = ({
  categories,
  selectedCategoryValues,
}: {
  categories: FieldMetadataCategoryOption[];
  selectedCategoryValues: string[];
}) => {
  const selectedCategoryLabels = selectedCategoryValues.map(
    (categoryValue) =>
      categories.find((category) => category.value === categoryValue)?.label ??
      categoryValue,
  );

  const categoryCount = selectedCategoryLabels.length;

  return categoryCount > MAX_CATEGORY_LABELS_TO_DISPLAY
    ? plural(categoryCount, { one: '# category', other: '# categories' })
    : selectedCategoryLabels.join(', ');
};
