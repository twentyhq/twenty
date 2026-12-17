import { ViewFilterOperand } from 'twenty-shared/types';

import { getInboxViewScope } from '@/inbox/utils/getInboxViewScope';
import { ViewPresetFilter } from '~/generated-metadata/graphql';

const supportId = '60ad8440-7588-4e8d-9b26-9ffb77d1ad15';
const salesId = '022cd0ad-8019-4c48-b27e-6177ad48871b';
const channelFilter = {
  id: 'channel',
  fieldMetadataId: 'channelId',
  operand: ViewFilterOperand.IS,
  value: JSON.stringify([supportId]),
};
const custom = { id: 'custom', viewFilters: [channelFilter] };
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
  channels: [supportId, salesId].map((id) => ({ id, isAccessible: true })),
  views: [custom, mentions, sales, open],
};

describe('getInboxViewScope', () => {
  it('keeps custom views and Mentions together and excludes other accessible channels', () => {
    expect(getInboxViewScope({ ...options, viewId: mentions.id })).toEqual({
      currentView: mentions,
      views: [custom, mentions],
    });
  });

  it('defaults to Inbox Open and keeps grouped, negative and multi-channel filters in Inbox', () => {
    const inboxViews = [
      { ...channelFilter, viewFilterGroupId: 'or' },
      { ...channelFilter, operand: ViewFilterOperand.IS_NOT },
      { ...channelFilter, value: JSON.stringify([supportId, salesId]) },
    ].map((filter, index) => ({ id: String(index), viewFilters: [filter] }));

    expect(
      getInboxViewScope({
        ...options,
        views: [...inboxViews, ...options.views],
        viewId: null,
      }),
    ).toEqual({ currentView: open, views: [...inboxViews, open] });
  });

  it('waits for channel access and rejects missing or inaccessible links', () => {
    const link = { ...options, viewId: mentions.id };

    expect(getInboxViewScope({ ...link, channels: null })).toBeNull();
    expect(getInboxViewScope({ ...link, viewId: 'missing' })).toBeUndefined();
    expect(getInboxViewScope({ ...link, channels: [] })).toBeUndefined();
    expect(
      getInboxViewScope({
        ...link,
        channels: [{ id: supportId, isAccessible: false }],
      }),
    ).toBeUndefined();
  });
});
