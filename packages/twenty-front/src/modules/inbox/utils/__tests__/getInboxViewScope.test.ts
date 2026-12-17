import { ViewFilterOperand } from 'twenty-shared/types';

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
  channelFieldId: channelFilter.fieldMetadataId,
  channels: [support],
  views: [custom, mentions, sales, open],
};

describe('getInboxViewScope', () => {
  it('preserves a direct link to a custom channel view and its saved filters', () => {
    expect(getInboxViewScope({ ...options, viewId: custom.id })).toEqual({
      currentView: custom,
      channelId: support.id,
    });
  });

  it('opens the plain channel preset even after reordering or renaming views', () => {
    const channelOpen = {
      id: 'plain',
      name: 'Ouvert',
      presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
      viewFilters: [channelFilter],
    };
    const scope = getInboxViewScope({
      ...options,
      views: [
        ...options.views,
        {
          ...channelOpen,
          id: 'assigned',
          name: 'Open',
          viewFilters: [channelFilter, assignment],
        },
        { ...channelOpen, id: 'search', anyFieldFilterValue: 'acme' },
        channelOpen,
      ],
      viewId: null,
      defaultChannelId: support.id,
    });

    expect(scope?.currentView.id).toBe(channelOpen.id);
    expect(scope?.channelId).toBe(support.id);
  });

  it('stays in the requested channel when Open or all its views are missing', () => {
    const destination = {
      ...options,
      viewId: null,
      defaultChannelId: support.id,
    };

    expect(getInboxViewScope(destination)?.currentView.id).toBe(custom.id);
    expect(getInboxViewScope({ ...destination, views: [] })).toBeUndefined();
    expect(getInboxViewScope({ ...destination, channels: [] })).toBeUndefined();
  });

  it('opens personal Open before a narrower view with the same preset', () => {
    const scope = getInboxViewScope({
      ...options,
      views: [
        { ...open, id: 'assigned', viewFilters: [assignment] },
        ...options.views,
      ],
      viewId: null,
    });

    expect(scope?.currentView).toBe(open);
  });

  it('distinguishes loading a direct link from a missing view or lost access', () => {
    const link = { ...options, viewId: mentions.id };
    expect(getInboxViewScope({ ...link, channels: null })?.channelId).toBe(
      support.id,
    );
    expect(
      getInboxViewScope({ ...link, channelFieldId: undefined }),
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
});
