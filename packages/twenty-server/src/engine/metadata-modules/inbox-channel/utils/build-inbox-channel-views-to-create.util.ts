import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewFilterOperand } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v4, v7 } from 'uuid';

import { INBOX_CHANNEL_VIEW_DEFINITIONS } from 'src/engine/metadata-modules/inbox-channel/constants/inbox-channel-view-definitions.constant';
import { type InboxChannelViewsToCreate } from 'src/engine/metadata-modules/inbox-channel/types/inbox-channel-views-to-create.type';
import { buildInboxThreadViewFieldsToCreate } from 'src/engine/metadata-modules/inbox-channel/utils/build-inbox-thread-view-fields-to-create.util';
import { buildInboxThreadViewSortToCreate } from 'src/engine/metadata-modules/inbox-channel/utils/build-inbox-thread-view-sort-to-create.util';
import { buildBaseUniversalFlatView } from 'src/engine/metadata-modules/view/utils/build-base-universal-flat-view.util';
import { INBOX_THREAD_LIST_VIEW_UNIVERSAL_PROPERTIES } from 'src/engine/workspace-manager/twenty-standard-application/constants/inbox-thread-list-view-universal-properties.constant';

export const buildInboxChannelViewsToCreate = ({
  channelId,
  definitions = INBOX_CHANNEL_VIEW_DEFINITIONS,
  applicationUniversalIdentifier,
}: {
  channelId: string;
  definitions?: readonly (typeof INBOX_CHANNEL_VIEW_DEFINITIONS)[number][];
  applicationUniversalIdentifier: string;
}): InboxChannelViewsToCreate => {
  const viewsToCreate: InboxChannelViewsToCreate['viewsToCreate'] = [];
  const viewFiltersToCreate: InboxChannelViewsToCreate['viewFiltersToCreate'] =
    [];
  const viewFieldsToCreate: InboxChannelViewsToCreate['viewFieldsToCreate'] =
    [];
  const viewSortsToCreate: InboxChannelViewsToCreate['viewSortsToCreate'] = [];

  const channelFilter = {
    fieldMetadataUniversalIdentifier:
      STANDARD_OBJECTS.inboxThread.fields.channelId.universalIdentifier,
    operand: ViewFilterOperand.IS,
    value: JSON.stringify([channelId]),
  };

  for (const definition of definitions) {
    const view = {
      ...buildBaseUniversalFlatView({
        objectMetadataUniversalIdentifier:
          STANDARD_OBJECTS.inboxThread.universalIdentifier,
        applicationUniversalIdentifier,
        universalIdentifier: v4(),
        name: definition.name,
        key: null,
        icon: definition.icon,
        type: INBOX_THREAD_LIST_VIEW_UNIVERSAL_PROPERTIES.type,
        position: definition.position,
        isSystemSideEffect: false,
      }),
      ...INBOX_THREAD_LIST_VIEW_UNIVERSAL_PROPERTIES,
      presetFilter: definition.presetFilter,
    };

    viewsToCreate.push(view);

    viewFieldsToCreate.push(
      ...buildInboxThreadViewFieldsToCreate({
        viewUniversalIdentifier: view.universalIdentifier,
        applicationUniversalIdentifier,
        createdAt: view.createdAt,
      }),
    );

    viewSortsToCreate.push(
      buildInboxThreadViewSortToCreate({
        viewUniversalIdentifier: view.universalIdentifier,
        applicationUniversalIdentifier,
        createdAt: view.createdAt,
      }),
    );

    for (const viewFilter of [channelFilter, definition.filter].filter(
      isDefined,
    )) {
      viewFiltersToCreate.push({
        ...viewFilter,
        id: v7(),
        universalIdentifier: v4(),
        applicationUniversalIdentifier,
        viewUniversalIdentifier: view.universalIdentifier,
        subFieldName: null,
        viewFilterGroupUniversalIdentifier: null,
        positionInViewFilterGroup: null,
        relationTargetFieldMetadataUniversalIdentifier: null,
        createdAt: view.createdAt,
        updatedAt: view.createdAt,
        deletedAt: null,
        isActive: true,
        universalOverrides: null,
      });
    }
  }

  return {
    viewsToCreate,
    viewFiltersToCreate,
    viewFieldsToCreate,
    viewSortsToCreate,
  };
};
