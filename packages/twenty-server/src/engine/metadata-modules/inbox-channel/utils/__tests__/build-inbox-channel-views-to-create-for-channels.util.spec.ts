import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  ViewFilterOperand,
  ViewPresetFilter,
  ViewSortDirection,
  ViewType,
} from 'twenty-shared/types';

import { buildInboxChannelViewsToCreateForChannels } from 'src/engine/metadata-modules/inbox-channel/utils/build-inbox-channel-views-to-create-for-channels.util';

const CHANNEL_WITH_OPEN_VIEW_ID = '20202020-0000-4000-8000-00000000000a';
const CHANNEL_WITH_ASSIGNED_TO_ME_VIEW_ID =
  '20202020-0000-4000-8000-00000000000b';
const WORKSPACE_CUSTOM_APPLICATION = '20202020-0000-4000-8000-0000000000c1';

const {
  assignee,
  channelId: channelField,
  pendingQuestionMessageId,
} = STANDARD_OBJECTS.inboxThread.fields;

const CURRENT_MEMBER_FILTER_VALUE = JSON.stringify({
  isCurrentWorkspaceMemberSelected: true,
  selectedRecordIds: [],
});

const EXPECTED_INBOX_THREAD_VIEW_FIELDS = [
  { fieldName: 'title', isVisible: true },
  { fieldName: 'channelId', isVisible: true },
  { fieldName: 'lastMessageSenderWorkspaceMemberId', isVisible: false },
  { fieldName: 'lastMessageText', isVisible: true },
  { fieldName: 'assignee', isVisible: false },
  { fieldName: 'createdAt', isVisible: false },
] as const;

describe('buildInboxChannelViewsToCreateForChannels', () => {
  it('saves the Open variants with their own top-level filters', () => {
    const { viewsToCreate, viewFiltersToCreate } =
      buildInboxChannelViewsToCreateForChannels({
        channelIds: [CHANNEL_WITH_OPEN_VIEW_ID],
        flatViewMaps: { byUniversalIdentifier: {} },
        flatViewFilterMaps: { byUniversalIdentifier: {} },
        applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
      });

    const additionalFilters = viewFiltersToCreate
      .filter(
        ({ fieldMetadataUniversalIdentifier }) =>
          fieldMetadataUniversalIdentifier !== channelField.universalIdentifier,
      )
      .map((filter) => ({
        name: viewsToCreate.find(
          ({ universalIdentifier }) =>
            universalIdentifier === filter.viewUniversalIdentifier,
        )?.name,
        field: filter.fieldMetadataUniversalIdentifier,
        operand: filter.operand,
        value: filter.value,
        group: filter.viewFilterGroupUniversalIdentifier,
      }));

    expect(additionalFilters).toEqual([
      {
        name: 'Needs input',
        field: pendingQuestionMessageId.universalIdentifier,
        operand: ViewFilterOperand.IS_NOT_EMPTY,
        value: '',
        group: null,
      },
      {
        name: 'Assigned to me',
        field: assignee.universalIdentifier,
        operand: ViewFilterOperand.IS,
        value: CURRENT_MEMBER_FILTER_VALUE,
        group: null,
      },
      {
        name: 'Unassigned',
        field: assignee.universalIdentifier,
        operand: ViewFilterOperand.IS_EMPTY,
        value: '',
        group: null,
      },
    ]);
  });

  it('should create only the views a channel does not have yet', () => {
    const channelOpenPreset = {
      presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
      isPrivate: false,
      anyFieldFilterValue: null,
    };
    const openViewFilter = {
      viewUniversalIdentifier: 'openView',
      fieldMetadataUniversalIdentifier: channelField.universalIdentifier,
      operand: ViewFilterOperand.IS,
      value: JSON.stringify([CHANNEL_WITH_OPEN_VIEW_ID]),
      viewFilterGroupId: null,
      relationTargetFieldMetadataId: null,
      applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
      isActive: true,
      overrides: null,
    };
    const assigneeFilter = {
      ...openViewFilter,
      viewUniversalIdentifier: 'assignedToMeView',
      fieldMetadataUniversalIdentifier: assignee.universalIdentifier,
      operand: ViewFilterOperand.IS,
      value: CURRENT_MEMBER_FILTER_VALUE,
    };

    const {
      viewsToCreate,
      viewFiltersToCreate,
      viewFieldsToCreate,
      viewSortsToCreate,
    } = buildInboxChannelViewsToCreateForChannels({
      channelIds: [
        CHANNEL_WITH_OPEN_VIEW_ID,
        CHANNEL_WITH_ASSIGNED_TO_ME_VIEW_ID,
      ],
      flatViewMaps: {
        byUniversalIdentifier: {
          openView: channelOpenPreset,
          assignedToMeView: channelOpenPreset,
          customView: channelOpenPreset,
        },
      },
      flatViewFilterMaps: {
        byUniversalIdentifier: {
          openViewFilter,
          assigneeFilter,
          assignedToMeViewFilter: {
            ...openViewFilter,
            viewUniversalIdentifier: 'assignedToMeView',
            value: JSON.stringify([CHANNEL_WITH_ASSIGNED_TO_ME_VIEW_ID]),
          },
          customChannelFilter: {
            ...openViewFilter,
            viewUniversalIdentifier: 'customView',
          },
          customAssigneeFilter: {
            ...assigneeFilter,
            viewUniversalIdentifier: 'customView',
            relationTargetFieldMetadataId: 'email',
          },
        },
      },
      applicationUniversalIdentifier: WORKSPACE_CUSTOM_APPLICATION,
    });

    const createdViewNames = (channelId: string) =>
      viewsToCreate
        .filter(({ universalIdentifier }) =>
          viewFiltersToCreate.some(
            (filter) =>
              filter.viewUniversalIdentifier === universalIdentifier &&
              filter.fieldMetadataUniversalIdentifier ===
                channelField.universalIdentifier &&
              filter.operand === ViewFilterOperand.IS &&
              filter.value === JSON.stringify([channelId]) &&
              filter.viewFilterGroupUniversalIdentifier === null,
          ),
        )
        .map(({ name }) => name);

    expect(createdViewNames(CHANNEL_WITH_OPEN_VIEW_ID)).toEqual([
      'Needs input',
      'Mentions',
      'Assigned to me',
      'Unassigned',
      'Snoozed',
      'Done',
    ]);
    expect(createdViewNames(CHANNEL_WITH_ASSIGNED_TO_ME_VIEW_ID)).toEqual([
      'Open',
      'Needs input',
      'Mentions',
      'Unassigned',
      'Snoozed',
      'Done',
    ]);

    const [needsInputView] = viewsToCreate;

    expect(needsInputView).toMatchObject({
      type: ViewType.LIST,
      isCompact: false,
      listPinnedFieldMetadataUniversalIdentifier:
        STANDARD_OBJECTS.inboxThread.fields.lastActivityAt.universalIdentifier,
    });
    expect(
      viewFieldsToCreate.filter(
        ({ viewUniversalIdentifier }) =>
          viewUniversalIdentifier === needsInputView.universalIdentifier,
      ),
    ).toMatchObject(
      EXPECTED_INBOX_THREAD_VIEW_FIELDS.map(
        ({ fieldName, isVisible }, position) => ({
          fieldMetadataUniversalIdentifier:
            STANDARD_OBJECTS.inboxThread.fields[fieldName].universalIdentifier,
          position,
          isVisible,
        }),
      ),
    );
    expect(viewFieldsToCreate).toHaveLength(
      viewsToCreate.length * EXPECTED_INBOX_THREAD_VIEW_FIELDS.length,
    );
    expect(viewSortsToCreate).toMatchObject(
      viewsToCreate.map(({ universalIdentifier }) => ({
        viewUniversalIdentifier: universalIdentifier,
        fieldMetadataUniversalIdentifier:
          STANDARD_OBJECTS.inboxThread.fields.lastActivityAt
            .universalIdentifier,
        direction: ViewSortDirection.DESC,
      })),
    );
  });
});
