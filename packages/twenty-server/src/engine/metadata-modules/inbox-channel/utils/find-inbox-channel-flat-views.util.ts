import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewFilterOperand, type ViewPresetFilter } from 'twenty-shared/types';
import { arrayOfUuidOrVariableSchema, isDefined } from 'twenty-shared/utils';

import { INBOX_CHANNEL_VIEW_DEFINITIONS } from 'src/engine/metadata-modules/inbox-channel/constants/inbox-channel-view-definitions.constant';
import { type InboxChannelViewCandidateMaps } from 'src/engine/metadata-modules/inbox-channel/types/inbox-channel-view-candidate-maps.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { resolveActiveFlatEntities } from 'src/engine/metadata-modules/overrides/utils/resolve-active-flat-entities.util';

const CHANNEL_FIELD_UNIVERSAL_IDENTIFIER =
  STANDARD_OBJECTS.inboxThread.fields.channelId.universalIdentifier;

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
    .filter((viewFilter) => {
      if (
        viewFilter.fieldMetadataUniversalIdentifier !==
          CHANNEL_FIELD_UNIVERSAL_IDENTIFIER ||
        viewFilter.operand !== ViewFilterOperand.IS ||
        isDefined(viewFilter.viewFilterGroupId)
      ) {
        return false;
      }

      const filteredChannelIds = arrayOfUuidOrVariableSchema.parse(
        viewFilter.value,
      );

      return (
        filteredChannelIds.length === 1 && filteredChannelIds[0] === channelId
      );
    })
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
