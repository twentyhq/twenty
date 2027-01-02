import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { toSpliced } from '~/utils/array/toSpliced';

export const computeUpdatedMultiItemFieldItems = <TItem>({
  sanitizedInput,
  items,
  editingIndex,
  singleItemMode,
  formatInput,
}: {
  sanitizedInput: string;
  items: TItem[];
  editingIndex: number | null;
  singleItemMode: boolean;
  formatInput: (params: { input: string; itemIndex?: number }) => TItem;
}): TItem[] => {
  const isAdding = !isDefined(editingIndex);

  if (!isNonEmptyString(sanitizedInput)) {
    if (isAdding) {
      return items;
    }
    if (singleItemMode) {
      return [];
    }
    return toSpliced(items, editingIndex, 1);
  }

  const newItem = formatInput({
    input: sanitizedInput,
    itemIndex: isAdding ? undefined : editingIndex,
  });

  return isAdding
    ? [...items, newItem]
    : toSpliced(items, editingIndex, 1, newItem);
};
