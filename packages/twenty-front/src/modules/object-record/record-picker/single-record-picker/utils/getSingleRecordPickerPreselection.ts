import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type SelectableListPreselection } from '@/ui/layout/selectable-list/types/SelectableListPreselection';

export const getSingleRecordPickerPreselection = ({
  hasEmptyOption,
  searchFilter,
  isSearchLoading,
  firstMatchingRecordId,
}: {
  hasEmptyOption: boolean;
  searchFilter: string;
  isSearchLoading: boolean;
  firstMatchingRecordId?: string;
}): SelectableListPreselection => {
  if (!hasEmptyOption) {
    return 'first-item';
  }

  if (
    !isNonEmptyString(searchFilter) ||
    isSearchLoading ||
    !isDefined(firstMatchingRecordId)
  ) {
    return 'none';
  }

  return { itemId: firstMatchingRecordId };
};
