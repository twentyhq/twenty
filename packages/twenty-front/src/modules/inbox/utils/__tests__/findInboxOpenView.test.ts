import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { ViewFilterOperand } from 'twenty-shared/types';

import { findInboxOpenView } from '@/inbox/utils/findInboxOpenView';
import { ViewPresetFilter } from '~/generated-metadata/graphql';

const channelId = '60ad8440-7588-4e8d-9b26-9ffb77d1ad15';
const channelFilter = {
  id: 'channel',
  fieldMetadataId: 'channelId',
  operand: ViewFilterOperand.IS,
  value: JSON.stringify([channelId]),
};
const channelOpen = {
  id: 'support',
  isPrivate: false,
  presetFilter: ViewPresetFilter.INBOX_CHANNEL_OPEN,
  viewFilters: [channelFilter],
};

describe('findInboxOpenView', () => {
  it('finds the personal Open view by its standard identifier', () => {
    const personalOpen = {
      id: 'personal',
      universalIdentifier:
        STANDARD_OBJECTS.inboxThread.views.open.universalIdentifier,
      isPrivate: false,
      viewFilters: [],
    };

    expect(findInboxOpenView({ views: [channelOpen, personalOpen] })?.id).toBe(
      personalOpen.id,
    );
  });

  it('skips other channels and narrower views sharing the Open preset', () => {
    const otherViews = [
      { ...channelOpen, id: 'private', isPrivate: true },
      { ...channelOpen, id: 'search', anyFieldFilterValue: 'acme' },
      {
        ...channelOpen,
        id: 'assigned',
        viewFilters: [
          channelFilter,
          { ...channelFilter, fieldMetadataId: 'assigneeId' },
        ],
      },
      {
        ...channelOpen,
        id: 'sales',
        viewFilters: [
          {
            ...channelFilter,
            value: '["022cd0ad-8019-4c48-b27e-6177ad48871b"]',
          },
        ],
      },
    ];
    const targetChannel = {
      channelId,
      channelFieldId: channelFilter.fieldMetadataId,
    };

    expect(
      findInboxOpenView({ ...targetChannel, views: otherViews }),
    ).toBeUndefined();
    expect(
      findInboxOpenView({
        ...targetChannel,
        views: [...otherViews, channelOpen],
      })?.id,
    ).toBe(channelOpen.id);
  });
});
