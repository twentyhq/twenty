import { isArray, isString } from '@sniptt/guards';
import { ViewFilterOperand } from 'twenty-shared/types';
import { isDefined, isValidUuid, parseJson } from 'twenty-shared/utils';

import { type ViewFilter } from '@/views/types/ViewFilter';

export const getInboxViewChannelFilter = ({
  viewFilters,
  channelFieldMetadataId,
}: {
  viewFilters: ViewFilter[];
  channelFieldMetadataId: string;
}) => {
  for (const filter of viewFilters) {
    if (
      filter.fieldMetadataId !== channelFieldMetadataId ||
      filter.operand !== ViewFilterOperand.IS ||
      isDefined(filter.viewFilterGroupId)
    ) {
      continue;
    }

    const value = parseJson<unknown>(filter.value);

    if (
      isArray(value) &&
      value.length === 1 &&
      isString(value[0]) &&
      isValidUuid(value[0])
    ) {
      return { channelId: value[0], filter };
    }
  }
};
