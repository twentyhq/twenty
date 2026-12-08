import { ViewFilterOperand } from 'twenty-shared/types';
import { arrayOfUuidOrVariableSchema, isDefined } from 'twenty-shared/utils';

import { type View } from '@/views/types/View';

export const getInboxThreadViewChannelId = ({
  view,
  channelFieldMetadataId,
}: {
  view: Pick<View, 'viewFilters'>;
  channelFieldMetadataId: string | undefined;
}): string | undefined => {
  if (!isDefined(channelFieldMetadataId)) {
    return undefined;
  }

  for (const viewFilter of view.viewFilters) {
    if (
      viewFilter.fieldMetadataId !== channelFieldMetadataId ||
      viewFilter.operand !== ViewFilterOperand.IS ||
      isDefined(viewFilter.viewFilterGroupId)
    ) {
      continue;
    }

    const filteredChannelIds = arrayOfUuidOrVariableSchema.parse(
      viewFilter.value,
    );

    if (filteredChannelIds.length === 1) {
      return filteredChannelIds[0];
    }
  }

  return undefined;
};
