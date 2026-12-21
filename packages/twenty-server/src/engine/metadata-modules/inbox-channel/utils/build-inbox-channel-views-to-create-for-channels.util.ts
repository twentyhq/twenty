import groupBy from 'lodash.groupby';
import { isDefined } from 'twenty-shared/utils';

import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { INBOX_CHANNEL_VIEW_DEFINITIONS } from 'src/engine/metadata-modules/inbox-channel/constants/inbox-channel-view-definitions.constant';
import { type InboxChannelViewCandidateMaps } from 'src/engine/metadata-modules/inbox-channel/types/inbox-channel-view-candidate-maps.type';
import { type InboxChannelViewsToCreate } from 'src/engine/metadata-modules/inbox-channel/types/inbox-channel-views-to-create.type';
import { buildInboxChannelViewsToCreate } from 'src/engine/metadata-modules/inbox-channel/utils/build-inbox-channel-views-to-create.util';
import { doesInboxChannelViewMatchDefinition } from 'src/engine/metadata-modules/inbox-channel/utils/does-inbox-channel-view-match-definition.util';
import { getInboxChannelIdFromViewFilter } from 'src/engine/metadata-modules/inbox-channel/utils/get-inbox-channel-id-from-view-filter.util';

type ChannelView = Pick<
  FlatView,
  'presetFilter' | 'isPrivate' | 'anyFieldFilterValue'
>;

export const buildInboxChannelViewsToCreateForChannels = ({
  channelIds,
  flatViewMaps,
  flatViewFilterMaps,
  applicationUniversalIdentifier,
}: {
  channelIds: string[];
  applicationUniversalIdentifier: string;
} & InboxChannelViewCandidateMaps<ChannelView>): InboxChannelViewsToCreate => {
  const filters = Object.values(
    flatViewFilterMaps.byUniversalIdentifier,
  ).filter(isDefined);
  const filtersByView = groupBy(filters, 'viewUniversalIdentifier');
  const filtersByChannel = groupBy(filters, (filter) =>
    getInboxChannelIdFromViewFilter(filter),
  );

  const channelViewsToCreate = channelIds.map((channelId) => {
    const channelFilters = filtersByChannel[channelId] ?? [];
    const missingDefinitions = INBOX_CHANNEL_VIEW_DEFINITIONS.filter(
      (definition) =>
        !channelFilters.some(({ viewUniversalIdentifier }) =>
          doesInboxChannelViewMatchDefinition({
            view: flatViewMaps.byUniversalIdentifier[viewUniversalIdentifier],
            viewFilters: filtersByView[viewUniversalIdentifier],
            definition,
          }),
        ),
    );

    return buildInboxChannelViewsToCreate({
      channelId,
      definitions: missingDefinitions,
      applicationUniversalIdentifier,
    });
  });

  return {
    viewsToCreate: channelViewsToCreate.flatMap(
      ({ viewsToCreate }) => viewsToCreate,
    ),
    viewFiltersToCreate: channelViewsToCreate.flatMap(
      ({ viewFiltersToCreate }) => viewFiltersToCreate,
    ),
    viewFieldsToCreate: channelViewsToCreate.flatMap(
      ({ viewFieldsToCreate }) => viewFieldsToCreate,
    ),
    viewSortsToCreate: channelViewsToCreate.flatMap(
      ({ viewSortsToCreate }) => viewSortsToCreate,
    ),
  };
};
