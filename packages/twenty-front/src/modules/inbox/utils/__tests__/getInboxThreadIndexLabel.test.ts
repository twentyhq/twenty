import { type MessageDescriptor } from '@lingui/core';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { getInboxThreadIndexLabel } from '@/inbox/utils/getInboxThreadIndexLabel';

const translate = ({ message }: MessageDescriptor) => `Localized ${message}`;

describe('getInboxThreadIndexLabel', () => {
  it.each([
    'Chats',
    'Inbox threads',
    'Localized Chats',
    'Localized Inbox threads',
  ])(
    'shows the localized Inbox title for the default label %s',
    (labelPlural) => {
      expect(
        getInboxThreadIndexLabel({
          objectMetadataItem: {
            nameSingular: StandardObjectNameSingular.InboxThread,
            labelPlural,
          },
          isInboxEnabled: true,
          translate,
        }),
      ).toBe('Localized Inbox');
    },
  );

  it.each([
    {
      nameSingular: StandardObjectNameSingular.InboxThread,
      isInboxEnabled: true,
      labelPlural: 'Conversations',
    },
    {
      nameSingular: StandardObjectNameSingular.InboxThread,
      isInboxEnabled: false,
      labelPlural: 'Chats',
    },
    { nameSingular: 'customChat', isInboxEnabled: true, labelPlural: 'Chats' },
  ])(
    'keeps $labelPlural for $nameSingular with Inbox enabled = $isInboxEnabled',
    ({ nameSingular, isInboxEnabled, labelPlural }) => {
      expect(
        getInboxThreadIndexLabel({
          objectMetadataItem: { nameSingular, labelPlural },
          isInboxEnabled,
          translate,
        }),
      ).toBe(labelPlural);
    },
  );
});
