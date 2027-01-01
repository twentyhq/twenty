import { type ViewPresetFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { INBOX_CHANNEL_VIEW_DEFINITIONS } from 'src/engine/metadata-modules/inbox-channel/constants/inbox-channel-view-definitions.constant';
import { type InboxChannelViewCandidateMaps } from 'src/engine/metadata-modules/inbox-channel/types/inbox-channel-view-candidate-maps.type';
import { getInboxChannelIdFromViewFilter } from 'src/engine/metadata-modules/inbox-channel/utils/get-inbox-channel-id-from-view-filter.util';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveActiveFlatEntities } from 'src/engine/metadata-modules/overrides/utils/resolve-active-flat-entities.util';

const CHANNEL_VIEW_PRESET_FILTERS: (ViewPresetFilter | null)[] =
  INBOX_CHANNEL_VIEW_DEFINITIONS.map(({ presetFilter }) => presetFilter);

export const findInboxChannelFlatViews = <
  TFlatView extends Pick<FlatView, 'presetFilter'>,
>({
  channelId,
  flatViewMaps,
  flatViewFilterMaps,
}: {
  channelId: string;
} & InboxChannelViewCandidateMaps<TFlatView>): TFlatView[] => {
  const viewUniversalIdentifiers = resolveActiveFlatEntities({
    metadataName: 'viewFilter',
    flatEntities: Object.values(
      flatViewFilterMaps.byUniversalIdentifier,
    ).filter(isDefined),
  })
    .filter(
      (viewFilter) => getInboxChannelIdFromViewFilter(viewFilter) === channelId,
    )
    .map((viewFilter) => viewFilter.viewUniversalIdentifier);

  return [...new Set(viewUniversalIdentifiers)]
    .map(
      (viewUniversalIdentifier) =>
        flatViewMaps.byUniversalIdentifier[viewUniversalIdentifier],
    )
    .filter(isDefined)
    .filter(({ presetFilter }) =>
      CHANNEL_VIEW_PRESET_FILTERS.includes(presetFilter),
    );
};
