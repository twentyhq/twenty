import { isArray, isString } from '@sniptt/guards';
import { ViewFilterOperand } from 'twenty-shared/types';
import { isDefined, isValidUuid, parseJson } from 'twenty-shared/utils';

import { type View } from '@/views/types/View';

export const getSingleUuidFromViewFilters = ({
  view,
  fieldMetadataId,
}: {
  view: Pick<View, 'viewFilters'>;
  fieldMetadataId: string;
}) => {
  for (const filter of view.viewFilters) {
    if (
      filter.fieldMetadataId !== fieldMetadataId ||
      filter.operand !== ViewFilterOperand.IS ||
      isDefined(filter.viewFilterGroupId)
    ) {
      continue;
    }

    const selectedIds = parseJson<unknown>(filter.value);

    if (
      isArray(selectedIds) &&
      selectedIds.length === 1 &&
      isString(selectedIds[0]) &&
      isValidUuid(selectedIds[0])
    ) {
      return selectedIds[0];
    }
  }
};
