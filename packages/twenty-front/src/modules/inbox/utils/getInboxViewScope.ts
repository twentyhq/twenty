import { isDefined } from 'twenty-shared/utils';

import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { getDefaultInboxView } from '@/inbox/utils/getDefaultInboxView';
import { getInboxViewChannelFilter } from '@/inbox/utils/getInboxViewChannelFilter';
import { type View } from '@/views/types/View';
import { computeViewPickerVisibleViews } from '@/views/view-picker/utils/computeViewPickerVisibleViews';

export const getInboxViewScope = <
  TView extends Pick<
    View,
    'id' | 'key' | 'presetFilter' | 'viewFilters' | 'anyFieldFilterValue'
  >,
>({
  views,
  viewId,
  channels,
  channelFieldMetadataId,
}: {
  views: TView[];
  viewId: string | null;
  channels: Pick<AiChatChannel, 'id' | 'name' | 'isAccessible'>[] | null;
  channelFieldMetadataId: string;
}) => {
  const candidates = views.map((view) => ({
    view,
    channelFilter: getInboxViewChannelFilter({
      viewFilters: view.viewFilters,
      channelFieldMetadataId,
    }),
  }));
  const selected = candidates.find(({ view }) => view.id === viewId);
  const channelId = selected?.channelFilter?.channelId;
  const channel = channels?.find(
    ({ id, isAccessible }) => id === channelId && isAccessible,
  );

  if (isDefined(channelId) && isDefined(channels) && !isDefined(channel)) {
    return;
  }

  const viewsInScope = candidates
    .filter(({ channelFilter }) => channelFilter?.channelId === channelId)
    .map(({ view, channelFilter }) => {
      if (!isDefined(channelFilter)) {
        return view;
      }

      return {
        ...view,
        viewFilters: view.viewFilters.filter(
          (filter) => filter.id !== channelFilter.filter.id,
        ),
      };
    });
  const visibleViews = computeViewPickerVisibleViews({
    views: viewsInScope,
    currentViewId: viewId ?? undefined,
  });
  const currentView = isDefined(viewId)
    ? visibleViews.find((view) => view.id === viewId)
    : getDefaultInboxView({ views: visibleViews, isChannel: false });

  if (!isDefined(currentView)) {
    return;
  }

  const fallbackView = getDefaultInboxView({
    views: visibleViews.filter((view) => view.id !== currentView.id),
    isChannel: isDefined(channelId),
  });
  const channelFilter = selected?.channelFilter?.filter;

  return {
    views: visibleViews,
    currentView,
    fallbackViewId: fallbackView?.id,
    channel,
    reservedFieldMetadataId: channelFieldMetadataId,
    lockedFilter: isDefined(channelFilter)
      ? { ...channelFilter, displayValue: channel?.name }
      : undefined,
  };
};
