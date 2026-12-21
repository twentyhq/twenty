import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type INBOX_CHANNEL_VIEW_DEFINITIONS } from 'src/engine/metadata-modules/inbox-channel/constants/inbox-channel-view-definitions.constant';

export const doesInboxChannelViewMatchDefinition = ({
  view,
  viewFilters,
  definition,
}: {
  view:
    | Pick<FlatView, 'presetFilter' | 'isPrivate' | 'anyFieldFilterValue'>
    | undefined;
  viewFilters: Pick<
    FlatViewFilter,
    | 'viewFilterGroupId'
    | 'relationTargetFieldMetadataId'
    | 'fieldMetadataUniversalIdentifier'
    | 'operand'
    | 'value'
  >[];
  definition: (typeof INBOX_CHANNEL_VIEW_DEFINITIONS)[number];
}) => {
  if (
    view?.presetFilter !== definition.presetFilter ||
    view.isPrivate ||
    isNonEmptyString(view.anyFieldFilterValue)
  ) {
    return false;
  }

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
