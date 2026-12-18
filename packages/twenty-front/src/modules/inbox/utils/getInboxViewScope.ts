import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { getInboxViewChannelId } from '@/inbox/utils/getInboxViewChannelId';
import { type View } from '@/views/types/View';
import { ViewPresetFilter } from '~/generated-metadata/graphql';

type InboxView = Pick<
  View,
  'id' | 'isPrivate' | 'presetFilter' | 'viewFilters' | 'anyFieldFilterValue'
>;

export const getInboxViewScope = ({
  views,
  viewId,
  defaultChannelId,
  channels,
  channelFieldId,
}: {
  views: InboxView[];
  viewId?: string | null;
  defaultChannelId?: string;
  channels: Pick<AiChatChannel, 'id' | 'isAccessible'>[] | null;
  channelFieldId?: string;
}) => {
  if (!isDefined(channelFieldId)) {
    return;
  }

  const isChannelDefault = isDefined(defaultChannelId);
  const defaultOpenPreset = isChannelDefault
    ? ViewPresetFilter.INBOX_CHANNEL_OPEN
    : ViewPresetFilter.INBOX_OPEN;

  const inboxView = views.find((view) => {
    if (isDefined(viewId)) {
      return view.id === viewId;
    }

    return (
      view.presetFilter === defaultOpenPreset &&
      !view.isPrivate &&
      !isNonEmptyString(view.anyFieldFilterValue) &&
      view.viewFilters.length === (isChannelDefault ? 1 : 0) &&
      getInboxViewChannelId({ view, channelFieldId }) === defaultChannelId
    );
  });

  if (!isDefined(inboxView)) {
    return;
  }

  const channelId = getInboxViewChannelId({ view: inboxView, channelFieldId });

  if (
    isDefined(channelId) &&
    isDefined(channels) &&
    !channels.some(
      (channel) => channel.id === channelId && channel.isAccessible,
    )
  ) {
    return;
  }

  const usesSharedChannelStatus =
    inboxView.presetFilter === ViewPresetFilter.INBOX_CHANNEL_OPEN ||
    inboxView.presetFilter === ViewPresetFilter.INBOX_CHANNEL_SNOOZED ||
    inboxView.presetFilter === ViewPresetFilter.INBOX_CHANNEL_DONE;

  return {
    viewId: inboxView.id,
    channelId,
    isChannelAccessPending: isDefined(channelId) && !isDefined(channels),
    sharedStatusChannelId: usesSharedChannelStatus ? channelId : undefined,
  };
};
