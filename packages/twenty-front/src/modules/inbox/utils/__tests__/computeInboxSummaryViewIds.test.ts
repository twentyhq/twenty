import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewFilterOperand } from 'twenty-shared/types';

import { computeInboxSummaryViewIds } from '@/inbox/utils/computeInboxSummaryViewIds';
import { type ViewFilter } from '@/views/types/ViewFilter';
import { ViewPresetFilter } from '~/generated-metadata/graphql';

const CHANNEL_FIELD_METADATA_ID = 'channel-field';
const SALES_CHANNEL_ID = '20202020-0000-4000-8000-000000000001';
const SUPPORT_CHANNEL_ID = '20202020-0000-4000-8000-000000000002';
const INBOX_THREAD_STANDARD_VIEWS = STANDARD_OBJECTS.agentChatThread.views;

const buildChannelFilter = ({
  channelIds,
  overrides = {},
}: {
  channelIds: string[];
  overrides?: Partial<ViewFilter>;
}): ViewFilter => ({
  id: `filter-${channelIds.join('-')}`,
  fieldMetadataId: CHANNEL_FIELD_METADATA_ID,
  operand: ViewFilterOperand.IS,
  value: JSON.stringify(channelIds),
  ...overrides,
});

const buildView = ({
  id,
  presetFilter = null,
  universalIdentifier = `universal-${id}`,
  viewFilters = [],
}: {
  id: string;
  presetFilter?: ViewPresetFilter | null;
  universalIdentifier?: string;
  viewFilters?: ViewFilter[];
}) => ({ id, presetFilter, universalIdentifier, viewFilters });

const computeViewIds = ({
  views,
  accessibleChannelIds = [SALES_CHANNEL_ID, SUPPORT_CHANNEL_ID],
}: {
  views: ReturnType<typeof buildView>[];
  accessibleChannelIds?: string[];
}) =>
  computeInboxSummaryViewIds({
    views,
    channelFieldMetadataId: CHANNEL_FIELD_METADATA_ID,
    accessibleChannelIds,
  });

describe('computeInboxSummaryViewIds', () => {
  it('finds the personal views by their standard identifier', () => {
    expect(
      computeViewIds({
        views: [
          buildView({
            id: 'open',
            presetFilter: ViewPresetFilter.INBOX_OPEN,
            universalIdentifier:
              INBOX_THREAD_STANDARD_VIEWS.open.universalIdentifier,
          }),
          buildView({
            id: 'snoozed',
            presetFilter: ViewPresetFilter.INBOX_SNOOZED,
            universalIdentifier:
              INBOX_THREAD_STANDARD_VIEWS.snoozed.universalIdentifier,
          }),
          buildView({
            id: 'custom',
            presetFilter: ViewPresetFilter.INBOX_OPEN,
          }),
        ],
      }),
    ).toEqual({
      personal: { open: 'open' },
      byChannelId: {},
    });
  });

  it('groups the channel views by channel and keeps the first one of each preset', () => {
    expect(
      computeViewIds({
        views: [
          buildView({
            id: 'sales-open',
            presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
            viewFilters: [
              buildChannelFilter({ channelIds: [SALES_CHANNEL_ID] }),
            ],
          }),
          buildView({
            id: 'sales-open-copy',
            presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
            viewFilters: [
              buildChannelFilter({ channelIds: [SALES_CHANNEL_ID] }),
            ],
          }),
          buildView({
            id: 'sales-mentions',
            presetFilter: ViewPresetFilter.INBOX_MENTIONS,
            viewFilters: [
              buildChannelFilter({ channelIds: [SALES_CHANNEL_ID] }),
            ],
          }),
          buildView({
            id: 'support-done',
            presetFilter: ViewPresetFilter.INBOX_CHANNEL_DONE,
            viewFilters: [
              buildChannelFilter({ channelIds: [SUPPORT_CHANNEL_ID] }),
            ],
          }),
        ],
      }).byChannelId,
    ).toEqual({
      [SALES_CHANNEL_ID]: { open: 'sales-open', mentions: 'sales-mentions' },
      [SUPPORT_CHANNEL_ID]: { done: 'support-done' },
    });
  });

  it('leaves out views that do not belong to one accessible channel', () => {
    expect(
      computeViewIds({
        views: [
          buildView({
            id: 'support-open',
            presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
            viewFilters: [
              buildChannelFilter({ channelIds: [SUPPORT_CHANNEL_ID] }),
            ],
          }),
          buildView({
            id: 'two-channels',
            presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
            viewFilters: [
              buildChannelFilter({
                channelIds: [SALES_CHANNEL_ID, SUPPORT_CHANNEL_ID],
              }),
            ],
          }),
          buildView({
            id: 'grouped-filter',
            presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
            viewFilters: [
              buildChannelFilter({
                channelIds: [SALES_CHANNEL_ID],
                overrides: { viewFilterGroupId: 'group' },
              }),
            ],
          }),
          buildView({
            id: 'no-preset',
            viewFilters: [
              buildChannelFilter({ channelIds: [SALES_CHANNEL_ID] }),
            ],
          }),
        ],
        accessibleChannelIds: [SALES_CHANNEL_ID],
      }).byChannelId,
    ).toEqual({});
  });
});
