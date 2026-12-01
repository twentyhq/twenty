import { isNonEmptyString } from '@sniptt/guards';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewFilterOperand } from 'twenty-shared/types';
import { isDefined, parseJson } from 'twenty-shared/utils';

import { INBOX_CHANNEL_VIEW_PRESET_FILTERS } from '@/inbox/constants/InboxChannelViewPresetFilters';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type View } from '@/views/types/View';

export const getInboxViewChannelId = ({
  view,
  inboxThreadFields,
}: {
  view: Pick<View, 'viewFilters' | 'presetFilter'> | undefined;
  inboxThreadFields: Pick<FieldMetadataItem, 'id' | 'universalIdentifier'>[];
}): string | null => {
  if (
    !isDefined(view) ||
    !isDefined(view.presetFilter) ||
    !INBOX_CHANNEL_VIEW_PRESET_FILTERS.includes(view.presetFilter)
  ) {
    return null;
  }

  const channelIdField = inboxThreadFields.find(
    (field) =>
      field.universalIdentifier ===
      STANDARD_OBJECTS.agentChatThread.fields.channelId.universalIdentifier,
  );
  const channelViewFilters = view.viewFilters.filter(
    (viewFilter) =>
      viewFilter.fieldMetadataId === channelIdField?.id &&
      viewFilter.operand === ViewFilterOperand.IS &&
      !isDefined(viewFilter.viewFilterGroupId),
  );

  if (channelViewFilters.length !== 1) {
    return null;
  }

  const channelIds = parseJson<unknown>(channelViewFilters[0]?.value);

  if (!Array.isArray(channelIds) || channelIds.length !== 1) {
    return null;
  }

  const [channelId] = channelIds;

  return isNonEmptyString(channelId) ? channelId : null;
};
