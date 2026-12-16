import { type InboxChannelViewCandidateMaps } from 'src/engine/metadata-modules/inbox-channel/types/inbox-channel-view-candidate-maps.type';
import { type InboxChannelViewsToCreate } from 'src/engine/metadata-modules/inbox-channel/types/inbox-channel-views-to-create.type';
import { buildInboxChannelViewsToCreate } from 'src/engine/metadata-modules/inbox-channel/utils/build-inbox-channel-views-to-create.util';
import { findInboxChannelFlatViews } from 'src/engine/metadata-modules/inbox-channel/utils/find-inbox-channel-flat-views.util';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';

export const buildInboxChannelViewsToCreateForChannels = <
  TFlatView extends Pick<FlatView, 'presetFilter'>,
>({
  channelIds,
  flatViewMaps,
  flatViewFilterMaps,
  applicationUniversalIdentifier,
}: {
  channelIds: string[];
  applicationUniversalIdentifier: string;
} & InboxChannelViewCandidateMaps<TFlatView>): InboxChannelViewsToCreate => {
  const channelViewsToCreate = channelIds.map((channelId) =>
    buildInboxChannelViewsToCreate({
      channelId,
      existingPresetFilters: findInboxChannelFlatViews({
        channelId,
        flatViewMaps,
        flatViewFilterMaps,
      }).map(({ presetFilter }) => presetFilter),
      applicationUniversalIdentifier,
    }),
  );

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
