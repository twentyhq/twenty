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
const options = {
  channelFieldMetadataId: channelFilter.fieldMetadataId,
  channels: [support],
  views: [
    custom,
    mentions,
    {
      id: 'sales',
      viewFilters: [{ ...channelFilter, value: JSON.stringify([salesId]) }],
    },
    {
      id: 'multiple',
      viewFilters: [
        { ...channelFilter, value: JSON.stringify([support.id, salesId]) },
      ],
    },
    {
      id: 'excluding',
      viewFilters: [{ ...channelFilter, operand: ViewFilterOperand.IS_NOT }],
    },
    {
      id: 'optional',
      viewFilters: [{ ...channelFilter, viewFilterGroupId: 'or' }],
    },
    { id: 'open', presetFilter: ViewPresetFilter.INBOX_OPEN, viewFilters: [] },
  ],
};

describe('getInboxViewScope', () => {
  it('keeps a custom view and personal mentions together, with only other filters editable', () => {
    const scope = getInboxViewScope({ ...options, viewId: custom.id });

    expect(scope?.lockedFilter).toEqual({
      ...channelFilter,
      displayValue: support.name,
    });
    expect(scope?.views).toEqual([
      { ...custom, viewFilters: [assignment] },
      { ...mentions, viewFilters: [] },
    ]);
  });

  it.each(['open', mentions.id])(
    'excludes manual channel rules from %s even inside groups',
    (viewId) => {
      const scope = getInboxViewScope({ ...options, viewId });
      const manualChannel = {
        ...channelFilter,
        label: 'Channel',
        type: 'UUID' as const,
        displayValue: support.name,
      };
      const assignee = {
        ...manualChannel,
        ...assignment,
        label: 'Assignee',
        recordFilterGroupId: 'root',
      };
      const root = {
        id: 'root',
        logicalOperator: RecordFilterGroupLogicalOperator.OR,
      };
      const nested = {
        ...root,
        id: 'nested',
        parentRecordFilterGroupId: root.id,
      };

      expect(
        getEditableRecordFilters({
          reservedFieldMetadataId: scope?.reservedFieldMetadataId,
          recordFilterGroups: [root, nested],
          recordFilters: [
            manualChannel,
            {
              ...manualChannel,
              id: 'excluded',
              operand: ViewFilterOperand.IS_NOT,
              recordFilterGroupId: nested.id,
            },
            assignee,
          ],
        }),
      ).toEqual({ recordFilters: [assignee], recordFilterGroups: [root] });
    },
  );

  it('prefers the channel Open view for deletion while it remains available', () => {
    const open = {
      id: 'support-open',
      presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
      viewFilters: [channelFilter],
    };
    const scope = getInboxViewScope({
      ...options,
      views: [...options.views, open],
      viewId: custom.id,
    });

    expect(scope?.fallbackViewId).toBe(open.id);
    expect(
      getInboxViewScope({ ...options, viewId: custom.id })?.fallbackViewId,
    ).toBe(mentions.id);
  });

  it('opens Inbox without a view ID and keeps optional and negative filters there', () => {
    const scope = getInboxViewScope({ ...options, viewId: null });

    expect(scope?.currentView.id).toBe('open');
    expect(scope?.views.map(({ id }) => id)).toEqual([
      'multiple',
      'excluding',
      'optional',
      'open',
    ]);
  });

  it('never falls back to Inbox for missing views or lost channel access', () => {
    expect(
      getInboxViewScope({ ...options, viewId: 'missing' }),
    ).toBeUndefined();
    expect(getInboxViewScope({ ...options, viewId: 'sales' })).toBeUndefined();
    expect(
      getInboxViewScope({
        ...options,
        viewId: mentions.id,
        channels: [{ ...support, isAccessible: false }],
      }),
    ).toBeUndefined();
  });
});
