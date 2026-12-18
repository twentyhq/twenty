import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { getInboxViewChannelId } from '@/inbox/utils/getInboxViewChannelId';
import { type View } from '@/views/types/View';
import { ViewPresetFilter } from '~/generated-metadata/graphql';

export const getInboxViewScope = <
  TView extends Pick<
    View,
    'id' | 'isPrivate' | 'presetFilter' | 'viewFilters' | 'anyFieldFilterValue'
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

  const isChannel = isDefined(defaultChannelId);
  const openPreset = isChannel
    ? ViewPresetFilter.INBOX_CHANNEL_OPEN
    : ViewPresetFilter.INBOX_OPEN;

  const currentView = views.find((view) => {
    if (isDefined(viewId)) {
      return view.id === viewId;
    }

    return (
      view.presetFilter === openPreset &&
      !view.isPrivate &&
      !isNonEmptyString(view.anyFieldFilterValue) &&
      view.viewFilters.length === (isChannel ? 1 : 0) &&
      getInboxViewChannelId({ view, channelFieldId }) === defaultChannelId
    );
  });

  if (!isDefined(currentView)) {
    return;
  }

  const channelId = getInboxViewChannelId({
    view: currentView,
    channelFieldId,
  });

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
