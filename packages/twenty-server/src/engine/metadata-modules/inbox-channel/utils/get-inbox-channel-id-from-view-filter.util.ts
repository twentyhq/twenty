import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewFilterOperand } from 'twenty-shared/types';
import { arrayOfUuidOrVariableSchema, isDefined } from 'twenty-shared/utils';

import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';

export const getInboxChannelIdFromViewFilter = (
  filter: Pick<
    FlatViewFilter,
    | 'fieldMetadataUniversalIdentifier'
    | 'operand'
    | 'viewFilterGroupId'
    | 'value'
  >,
): string | undefined => {
  if (
    filter.fieldMetadataUniversalIdentifier !==
      STANDARD_OBJECTS.inboxThread.fields.channelId.universalIdentifier ||
    filter.operand !== ViewFilterOperand.IS ||
    isDefined(filter.viewFilterGroupId)
  ) {
    return;
  }

  const channelIds = arrayOfUuidOrVariableSchema.parse(filter.value);

  return channelIds.length === 1 ? channelIds[0] : undefined;
};
