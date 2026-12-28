import { isNonEmptyString } from '@sniptt/guards';
import groupBy from 'lodash.groupby';
import { isDefined } from 'twenty-shared/utils';

import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { INBOX_CHANNEL_VIEW_DEFINITIONS } from 'src/engine/metadata-modules/inbox-channel/constants/inbox-channel-view-definitions.constant';
import { type InboxChannelViewCandidateMaps } from 'src/engine/metadata-modules/inbox-channel/types/inbox-channel-view-candidate-maps.type';
import { type InboxChannelViewsToCreate } from 'src/engine/metadata-modules/inbox-channel/types/inbox-channel-views-to-create.type';
import { buildInboxChannelViewsToCreate } from 'src/engine/metadata-modules/inbox-channel/utils/build-inbox-channel-views-to-create.util';
import { getInboxChannelIdFromViewFilter } from 'src/engine/metadata-modules/inbox-channel/utils/get-inbox-channel-id-from-view-filter.util';
import { resolveActiveFlatEntities } from 'src/engine/metadata-modules/overrides/utils/resolve-active-flat-entities.util';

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
  const filters = resolveActiveFlatEntities({
    metadataName: 'viewFilter',
    flatEntities: Object.values(
      flatViewFilterMaps.byUniversalIdentifier,
    ).filter(isDefined),
  });
  const filtersByView = groupBy(filters, 'viewUniversalIdentifier');
  const filtersByChannel = groupBy(filters, (filter) =>
    getInboxChannelIdFromViewFilter(filter),
  );

  const matchesDefinition = ({
    viewUniversalIdentifier,
    definition,
  }: {
    viewUniversalIdentifier: string;
    definition: (typeof INBOX_CHANNEL_VIEW_DEFINITIONS)[number];
  }) => {
    const view = flatViewMaps.byUniversalIdentifier[viewUniversalIdentifier];

    if (
      view?.presetFilter !== definition.presetFilter ||
      view.isPrivate ||
      isNonEmptyString(view.anyFieldFilterValue)
    ) {
      return false;
    }

    const viewFilters = filtersByView[viewUniversalIdentifier];
    const { filter } = definition;

    if (!isDefined(filter)) {
      return viewFilters.length === 1;
    }

    return (
      viewFilters.length === 2 &&
      viewFilters.some(
        (savedFilter) =>
          !isDefined(savedFilter.viewFilterGroupId) &&
          !isDefined(savedFilter.relationTargetFieldMetadataId) &&
          savedFilter.fieldMetadataUniversalIdentifier ===
            filter.fieldMetadataUniversalIdentifier &&
          savedFilter.operand === filter.operand &&
          savedFilter.value === filter.value,
      )
    );
  };

  const channelViewsToCreate = channelIds.map((channelId) => {
    const channelFilters = filtersByChannel[channelId] ?? [];
    const missingDefinitions = INBOX_CHANNEL_VIEW_DEFINITIONS.filter(
      (definition) =>
        !channelFilters.some(({ viewUniversalIdentifier }) =>
          matchesDefinition({ viewUniversalIdentifier, definition }),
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
