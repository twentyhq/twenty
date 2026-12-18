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

    const selectedChannelIds = parseJson<unknown>(filter.value);

    if (
      isArray(selectedChannelIds) &&
      selectedChannelIds.length === 1 &&
      isString(selectedChannelIds[0]) &&
      isValidUuid(selectedChannelIds[0])
    ) {
      return selectedChannelIds[0];
    }
  }
};
