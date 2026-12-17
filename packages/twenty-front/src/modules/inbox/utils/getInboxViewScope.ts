import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { getInboxViewChannelId } from '@/inbox/utils/getInboxViewChannelId';
import { type View } from '@/views/types/View';
import { ViewKey } from '@/views/types/ViewKey';
import { ViewPresetFilter } from '~/generated-metadata/graphql';

export const getInboxViewScope = <
  TView extends Pick<
    View,
    'id' | 'key' | 'presetFilter' | 'viewFilters' | 'anyFieldFilterValue'
  >,
>({
  views,
  viewId,
  defaultChannelId,
  channels,
  channelFieldId,
}: {
  views: TView[];
  viewId: string | null;
  defaultChannelId?: string;
  channels: Pick<AiChatChannel, 'id' | 'isAccessible'>[] | null;
  channelFieldId?: string;
}) => {
  if (!isDefined(channelFieldId)) {
    return;
  }

  const getChannelId = (view: TView) =>
    getInboxViewChannelId({ view, channelFieldId });

  const getDefaultView = () => {
    const viewsInScope = views.filter(
      (view) => getChannelId(view) === defaultChannelId,
    );
    const isChannel = isDefined(defaultChannelId);
    const openPreset = isChannel
      ? ViewPresetFilter.INBOX_CHANNEL_OPEN
      : ViewPresetFilter.INBOX_OPEN;
    const requiredFilterCount = isChannel ? 1 : 0;

    return (
      viewsInScope.find(
        (view) =>
          view.presetFilter === openPreset &&
          view.viewFilters.length === requiredFilterCount &&
          !isNonEmptyString(view.anyFieldFilterValue),
      ) ??
      viewsInScope.find((view) => view.key !== ViewKey.INDEX) ??
      viewsInScope[0]
    );
  };

  const currentView = isDefined(viewId)
    ? views.find((view) => view.id === viewId)
    : getDefaultView();

  if (!isDefined(currentView)) {
    return;
  }

  const channelId = getChannelId(currentView);

  if (
    isDefined(channelId) &&
    isDefined(channels) &&
    !channels.some(
      (channel) => channel.id === channelId && channel.isAccessible,
    )
  ) {
    return;
  }

  return { currentView, channelId };
};
