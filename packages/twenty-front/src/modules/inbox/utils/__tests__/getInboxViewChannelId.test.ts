import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewFilterOperand } from 'twenty-shared/types';

import { getInboxViewChannelId } from '@/inbox/utils/getInboxViewChannelId';
import { ViewPresetFilter } from '~/generated-metadata/graphql';

const CHANNEL_ID_FIELD_METADATA_ID = 'channel-id-field';
const CHANNEL_ID = '6f0ea0a8-0d6f-4b0f-9c54-0d2b8a1f4c11';
const OTHER_CHANNEL_ID = '1b6e9b8a-2f0e-4f7a-8a65-3c1f1f0b2a77';
const INBOX_THREAD_FIELDS = [
  {
    id: CHANNEL_ID_FIELD_METADATA_ID,
    universalIdentifier:
      STANDARD_OBJECTS.agentChatThread.fields.channelId.universalIdentifier,
  },
];

const buildChannelViewFilter = ({
  channelIds,
  operand = ViewFilterOperand.IS,
  viewFilterGroupId = null,
}: {
  channelIds: string[];
  operand?: ViewFilterOperand;
  viewFilterGroupId?: string | null;
}) => ({
  id: `view-filter-${channelIds.join('-')}`,
  fieldMetadataId: CHANNEL_ID_FIELD_METADATA_ID,
  operand,
  value: JSON.stringify(channelIds),
  viewFilterGroupId,
});

const buildView = ({
  presetFilter = ViewPresetFilter.INBOX_CHANNEL_OPEN,
  viewFilters,
}: {
  presetFilter?: ViewPresetFilter;
  viewFilters: ReturnType<typeof buildChannelViewFilter>[];
}) => ({ presetFilter, viewFilters });

describe('getInboxViewChannelId', () => {
  it('reads the channel of a channel view', () => {
    expect(
      getInboxViewChannelId({
        view: buildView({
          viewFilters: [buildChannelViewFilter({ channelIds: [CHANNEL_ID] })],
        }),
        inboxThreadFields: INBOX_THREAD_FIELDS,
      }),
    ).toBe(CHANNEL_ID);
  });

  it.each([
    ['a view without a channel filter', buildView({ viewFilters: [] })],
    [
      'a personal view filtering on a channel',
      buildView({
        presetFilter: ViewPresetFilter.INBOX_OPEN,
        viewFilters: [buildChannelViewFilter({ channelIds: [CHANNEL_ID] })],
      }),
    ],
    [
      'a view filtering on several channels',
      buildView({
        viewFilters: [
          buildChannelViewFilter({
            channelIds: [CHANNEL_ID, OTHER_CHANNEL_ID],
          }),
        ],
      }),
    ],
    [
      'a view with two channel filters',
      buildView({
        viewFilters: [
          buildChannelViewFilter({ channelIds: [CHANNEL_ID] }),
          buildChannelViewFilter({ channelIds: [OTHER_CHANNEL_ID] }),
        ],
      }),
    ],
    [
      'a view whose channel filter sits in a filter group',
      buildView({
        viewFilters: [
          buildChannelViewFilter({
            channelIds: [CHANNEL_ID],
            viewFilterGroupId: 'view-filter-group',
          }),
        ],
      }),
    ],
    [
      'a view excluding a channel',
      buildView({
        viewFilters: [
          buildChannelViewFilter({
            channelIds: [CHANNEL_ID],
            operand: ViewFilterOperand.IS_NOT,
          }),
        ],
      }),
    ],
  ])('has no channel for %s', (_, view) => {
    expect(
      getInboxViewChannelId({ view, inboxThreadFields: INBOX_THREAD_FIELDS }),
    ).toBeNull();
  });
});
