import { isArray, isString } from '@sniptt/guards';
import { ViewFilterOperand } from 'twenty-shared/types';
import { isDefined, isValidUuid, parseJson } from 'twenty-shared/utils';

import { type View } from '@/views/types/View';

export const getInboxViewChannelId = ({
  view,
  channelFieldId,
}: {
  view: Pick<View, 'viewFilters'>;
  channelFieldId: string;
}) => {
  for (const filter of view.viewFilters) {
    if (
      filter.fieldMetadataId !== channelFieldId ||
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
      return value[0];
    }
  }
};
