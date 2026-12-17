import { ViewFilterOperand } from 'twenty-shared/types';

import { filterInboxViewsByChannel } from '@/inbox/utils/filterInboxViewsByChannel';
import { ViewPresetFilter } from '~/generated-metadata/graphql';

const supportId = '60ad8440-7588-4e8d-9b26-9ffb77d1ad15';
const salesId = '022cd0ad-8019-4c48-b27e-6177ad48871b';
const channelFilter = {
  id: 'channel',
  fieldMetadataId: 'channelId',
  operand: ViewFilterOperand.IS,
  value: JSON.stringify([supportId]),
};
const custom = { id: 'custom', isPrivate: true, viewFilters: [channelFilter] };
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
  channelFieldMetadataId: channelFilter.fieldMetadataId,
  accessibleChannels: [{ id: supportId }, { id: salesId }],
  views: [custom, mentions, sales, open],
  currentViewId: mentions.id,
};

describe('filterInboxViewsByChannel', () => {
  it('keeps private views and Mentions together and excludes other accessible channels', () => {
    expect(filterInboxViewsByChannel(options)).toEqual([custom, mentions]);
  });

  it('keeps grouped, negative and multi-channel filters in Inbox', () => {
    const inboxViews = [
      { ...channelFilter, viewFilterGroupId: 'or' },
      { ...channelFilter, operand: ViewFilterOperand.IS_NOT },
      { ...channelFilter, value: JSON.stringify([supportId, salesId]) },
    ].map((filter, index) => ({ id: String(index), viewFilters: [filter] }));

    expect(
      filterInboxViewsByChannel({
        ...options,
        views: [...inboxViews, ...options.views],
        currentViewId: open.id,
      }),
    ).toEqual([...inboxViews, open]);
  });

  it('shows no views if the current view, field metadata or channel access is missing', () => {
    expect(
      filterInboxViewsByChannel({ ...options, currentViewId: 'missing' }),
    ).toEqual([]);
    expect(
      filterInboxViewsByChannel({
        ...options,
        channelFieldMetadataId: undefined,
      }),
    ).toEqual([]);
    expect(
      filterInboxViewsByChannel({
        ...options,
        accessibleChannels: [{ id: salesId }],
      }),
    ).toEqual([]);
  });
});
