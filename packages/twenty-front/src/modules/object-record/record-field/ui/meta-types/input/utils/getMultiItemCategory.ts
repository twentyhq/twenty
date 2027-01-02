import { type MultiItemDetail } from '@/object-record/record-field/ui/meta-types/input/types/MultiItemInputConfig';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

export const getMultiItemCategory = ({
  categories,
  detail,
  existingItem,
}: {
  categories: FieldMetadataCategoryOption[];
  detail: MultiItemDetail;
  existingItem?: { category?: string | null };
}): { category?: string } => {
  const category = isNonEmptyArray(categories)
    ? detail
    : existingItem?.category;

  return isDefined(category) ? { category } : {};
};
