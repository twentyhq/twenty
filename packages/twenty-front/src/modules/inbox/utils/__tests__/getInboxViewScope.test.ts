import {
  RecordFilterGroupLogicalOperator,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { getEditableRecordFilters } from '@/object-record/record-filter/utils/getEditableRecordFilters';

import { getInboxViewScope } from '@/inbox/utils/getInboxViewScope';
import { ViewPresetFilter } from '~/generated-metadata/graphql';

const support = {
  id: '60ad8440-7588-4e8d-9b26-9ffb77d1ad15',
  name: 'Support',
  isAccessible: true,
};
const salesId = '022cd0ad-8019-4c48-b27e-6177ad48871b';
const channelFilter = {
  id: 'channel',
  fieldMetadataId: 'channelId',
  type: 'UUID' as const,
  label: 'Channel',
  displayValue: support.name,
  operand: ViewFilterOperand.IS,
  value: JSON.stringify([support.id]),
};
const assignment = {
  ...channelFilter,
  id: 'assignment',
  fieldMetadataId: 'assigneeId',
};
const custom = { id: 'custom', viewFilters: [assignment, channelFilter] };
const mentions = {
  id: 'mentions',
  presetFilter: ViewPresetFilter.INBOX_MENTIONS,
  viewFilters: [channelFilter],
};
const open = {
  id: 'open',
  presetFilter: ViewPresetFilter.INBOX_OPEN,
  viewFilters: [],
};
const sales = {
  id: 'sales',
  viewFilters: [{ ...channelFilter, value: JSON.stringify([salesId]) }],
};
const options = {
  channelField: { id: channelFilter.fieldMetadataId, label: 'Channel' },
  channels: [support],
  views: [custom, mentions, sales, open],
};

describe('getInboxViewScope', () => {
  it('keeps only the selected channel and separates its locked filter', () => {
    const scope = getInboxViewScope({ ...options, viewId: custom.id });

    expect(scope?.lockedFilter).toEqual(channelFilter);
    expect(scope?.views).toEqual([
      { ...custom, viewFilters: [assignment] },
      { ...mentions, viewFilters: [] },
    ]);
    expect(scope?.fallbackViewId).toBe(mentions.id);
  });

  it('prefers the channel Open view when deleting a custom view', () => {
    const channelOpen = {
      ...mentions,
      id: 'channel-open',
      presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
    };
    const scope = getInboxViewScope({
      ...options,
      views: [...options.views, channelOpen],
      viewId: custom.id,
    });

    expect(scope?.fallbackViewId).toBe(channelOpen.id);
  });

  it('defaults to Inbox Open and leaves grouped, negative and multi-channel rules in Inbox', () => {
    const inboxViews = [
      { ...channelFilter, viewFilterGroupId: 'or' },
      { ...channelFilter, operand: ViewFilterOperand.IS_NOT },
      { ...channelFilter, value: JSON.stringify([support.id, salesId]) },
    ].map((filter, index) => ({ id: String(index), viewFilters: [filter] }));
    const scope = getInboxViewScope({
      ...options,
      views: [...inboxViews, ...options.views],
      viewId: null,
    });

    expect(scope?.currentView).toBe(open);
    expect(scope?.views).toEqual([...inboxViews, open]);
  });

  it('distinguishes loading a direct link from a missing view or lost access', () => {
    const link = { ...options, viewId: mentions.id };
    expect(
      getInboxViewScope({ ...link, channels: null })?.lockedFilter?.id,
    ).toBe(channelFilter.id);
    expect(
      getInboxViewScope({ ...link, channelField: undefined }),
    ).toBeUndefined();
    expect(getInboxViewScope({ ...link, viewId: 'missing' })).toBeUndefined();
    expect(getInboxViewScope({ ...link, viewId: sales.id })).toBeUndefined();
    expect(
      getInboxViewScope({
        ...link,
        channels: [{ ...support, isAccessible: false }],
      }),
    ).toBeUndefined();
  });

  it.each([open.id, mentions.id])(
    'blocks manual channel filters in %s and prunes empty groups',
    (viewId) => {
      const scope = getInboxViewScope({ ...options, viewId });
      const group = {
        id: 'root',
        logicalOperator: RecordFilterGroupLogicalOperator.OR,
      };
      const result = getEditableRecordFilters({
        reservedFieldMetadataId: scope?.reservedFieldMetadataId,
        recordFilterGroups: [group],
        recordFilters: [
          channelFilter,
          {
            ...channelFilter,
            id: 'nested-channel',
            operand: ViewFilterOperand.IS_NOT,
            recordFilterGroupId: group.id,
          },
          assignment,
        ],
      });

      expect(result).toEqual({
        recordFilters: [assignment],
        recordFilterGroups: [],
      });
    },
  );
});
