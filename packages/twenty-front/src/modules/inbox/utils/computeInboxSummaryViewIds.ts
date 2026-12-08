import { isDefined } from 'twenty-shared/utils';

import { INBOX_CHANNEL_SUMMARY_VIEWS } from '@/inbox/constants/InboxChannelSummaryViews';
import { INBOX_PERSONAL_SUMMARY_VIEWS } from '@/inbox/constants/InboxPersonalSummaryViews';
import { type InboxSummaryViewIds } from '@/inbox/types/InboxSummaryViewIds';
import { getInboxThreadViewChannelId } from '@/inbox/utils/getInboxThreadViewChannelId';
import { type View } from '@/views/types/View';

export const computeInboxSummaryViewIds = ({
  views,
  channelFieldMetadataId,
  accessibleChannelIds,
}: {
  views: Pick<
    View,
    'id' | 'universalIdentifier' | 'presetFilter' | 'viewFilters'
  >[];
  channelFieldMetadataId: string | undefined;
  accessibleChannelIds: string[];
}): InboxSummaryViewIds => {
  const inboxSummaryViewIds: InboxSummaryViewIds = {
    personal: {},
    byChannelId: {},
  };

  for (const view of views) {
    const personalSummaryView = INBOX_PERSONAL_SUMMARY_VIEWS.find(
      ({ universalIdentifier }) =>
        universalIdentifier === view.universalIdentifier,
    );

    if (isDefined(personalSummaryView)) {
      inboxSummaryViewIds.personal[personalSummaryView.viewName] = view.id;
      continue;
    }

    const channelId = getInboxThreadViewChannelId({
      view,
      channelFieldMetadataId,
    });
    const channelSummaryView = INBOX_CHANNEL_SUMMARY_VIEWS.find(
      ({ presetFilter }) => presetFilter === view.presetFilter,
    );

    if (
      !isDefined(channelId) ||
      !isDefined(channelSummaryView) ||
      !accessibleChannelIds.includes(channelId) ||
      isDefined(
        inboxSummaryViewIds.byChannelId[channelId]?.[
          channelSummaryView.viewName
        ],
      )
    ) {
      continue;
    }

    inboxSummaryViewIds.byChannelId[channelId] = {
      ...inboxSummaryViewIds.byChannelId[channelId],
      [channelSummaryView.viewName]: view.id,
    };
  }

  return inboxSummaryViewIds;
};
