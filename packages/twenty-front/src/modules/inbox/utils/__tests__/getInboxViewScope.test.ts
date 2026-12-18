import { ViewFilterOperand } from 'twenty-shared/types';

import { getInboxViewScope } from '@/inbox/utils/getInboxViewScope';
import { ViewPresetFilter } from '~/generated-metadata/graphql';

const supportChannel = {
  id: '60ad8440-7588-4e8d-9b26-9ffb77d1ad15',
  name: 'Support',
  isAccessible: true,
};
const salesChannelId = '022cd0ad-8019-4c48-b27e-6177ad48871b';
const channelFilter = {
  id: 'channel',
  fieldMetadataId: 'channelId',
  type: 'UUID' as const,
  label: 'Channel',
  displayValue: supportChannel.name,
  operand: ViewFilterOperand.IS,
  value: JSON.stringify([supportChannel.id]),
};
const assigneeFilter = {
  ...channelFilter,
  id: 'assignment',
  fieldMetadataId: 'assigneeId',
};
const customChannelView = {
  isPrivate: true,
  id: 'custom',
  viewFilters: [assigneeFilter, channelFilter],
};
const assignedToMeView = {
  id: 'assigned-to-me',
  name: 'Open',
  isPrivate: false,
  presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
  viewFilters: [channelFilter, assigneeFilter],
};
const channelMentionsView = {
  isPrivate: false,
  id: 'mentions',
  presetFilter: ViewPresetFilter.INBOX_MENTIONS,
  viewFilters: [channelFilter],
};
const personalOpenView = {
  isPrivate: false,
  id: 'open',
  presetFilter: ViewPresetFilter.INBOX_OPEN,
  viewFilters: [],
};
const salesView = {
  isPrivate: false,
  id: 'sales',
  viewFilters: [{ ...channelFilter, value: JSON.stringify([salesChannelId]) }],
};
const inboxViewData = {
  channelFieldId: channelFilter.fieldMetadataId,
  channels: [supportChannel],
  views: [
    customChannelView,
    assignedToMeView,
    channelMentionsView,
    salesView,
    personalOpenView,
  ],
};

describe('getInboxViewScope', () => {
  it('preserves a direct link to a custom channel view', () => {
    expect(
      getInboxViewScope({ ...inboxViewData, viewId: customChannelView.id }),
    ).toEqual({
      viewId: customChannelView.id,
      sharedStatusChannelId: undefined,
      isChannelAccessPending: false,
      channelId: supportChannel.id,
    });
  });

  it('opens the plain channel preset even after reordering or renaming views', () => {
    const channelOpenView = {
      isPrivate: false,
      id: 'plain',
      name: 'Team queue',
      presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
      viewFilters: [channelFilter],
    };
    const inboxViewScope = getInboxViewScope({
      ...inboxViewData,
      views: [
        ...inboxViewData.views,
        { ...channelOpenView, id: 'search', anyFieldFilterValue: 'acme' },
        { ...channelOpenView, id: 'mine', isPrivate: true },
        channelOpenView,
      ],
      defaultChannelId: supportChannel.id,
    });

    expect(inboxViewScope?.viewId).toBe(channelOpenView.id);
    expect(inboxViewScope?.channelId).toBe(supportChannel.id);
  });

  it('does not substitute a different saved view when Open is missing', () => {
    expect(
      getInboxViewScope({
        ...inboxViewData,
        defaultChannelId: supportChannel.id,
      }),
    ).toBeUndefined();
  });

  it('opens personal Open before a narrower view with the same preset', () => {
    const inboxViewScope = getInboxViewScope({
      ...inboxViewData,
      views: [
        { ...personalOpenView, id: 'assigned', viewFilters: [assigneeFilter] },
        ...inboxViewData.views,
      ],
      viewId: null,
    });

    expect(inboxViewScope?.viewId).toBe(personalOpenView.id);
  });

  it('uses shared status for Assigned to me and member status for Mentions in the same channel', () => {
    expect(
      getInboxViewScope({ ...inboxViewData, viewId: assignedToMeView.id })
        ?.sharedStatusChannelId,
    ).toBe(supportChannel.id);
    expect(
      getInboxViewScope({ ...inboxViewData, viewId: channelMentionsView.id }),
    ).toMatchObject({
      channelId: supportChannel.id,
      sharedStatusChannelId: undefined,
    });
  });

  it('distinguishes loading a direct link from a missing view or lost access', () => {
    const mentionsLink = { ...inboxViewData, viewId: channelMentionsView.id };
    expect(
      getInboxViewScope({ ...mentionsLink, channels: null })
        ?.isChannelAccessPending,
    ).toBe(true);
    expect(
      getInboxViewScope({ ...mentionsLink, channels: [] }),
    ).toBeUndefined();
    expect(
      getInboxViewScope({ ...mentionsLink, channelFieldId: undefined }),
    ).toBeUndefined();
    expect(
      getInboxViewScope({ ...mentionsLink, viewId: 'missing' }),
    ).toBeUndefined();
    expect(
      getInboxViewScope({ ...mentionsLink, viewId: salesView.id }),
    ).toBeUndefined();
    expect(
      getInboxViewScope({
        ...mentionsLink,
        channels: [{ ...supportChannel, isAccessible: false }],
      }),
    ).toBeUndefined();
  });
});
