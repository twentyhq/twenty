import { isArray, isString } from '@sniptt/guards';
import { ViewFilterOperand } from 'twenty-shared/types';
import { isDefined, isValidUuid, parseJson } from 'twenty-shared/utils';

import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { type View } from '@/views/types/View';

export const filterInboxViewsByChannel = <
  TView extends Pick<View, 'id' | 'viewFilters'>,
>({
  views,
  currentViewId,
  accessibleChannels,
  channelFieldMetadataId,
}: {
  views: TView[];
  currentViewId?: string;
  accessibleChannels: Pick<AiChatChannel, 'id'>[];
  channelFieldMetadataId?: string;
}): TView[] => {
  const currentView = views.find((view) => view.id === currentViewId);

  if (!isDefined(channelFieldMetadataId) || !isDefined(currentView)) {
    return [];
  }

  const getChannelId = (view: TView) => {
    for (const filter of view.viewFilters) {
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
        return value[0];
      }
    }
  };

  const channelId = getChannelId(currentView);

  if (
    isDefined(channelId) &&
    !accessibleChannels.some((channel) => channel.id === channelId)
  ) {
    return [];
  }

  return views.filter((view) => getChannelId(view) === channelId);
};
