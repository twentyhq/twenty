import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { buildInboxThreadLastMessageSenderViewFieldsToHide } from 'src/database/commands/upgrade-version-command/2-77/utils/build-inbox-thread-last-message-sender-view-fields-to-hide.util';

const INBOX_THREAD_FIELDS = STANDARD_OBJECTS.inboxThread.fields;
const LAST_MESSAGE_SENDER_FIELD =
  INBOX_THREAD_FIELDS.lastMessageSenderWorkspaceMemberId.universalIdentifier;
const SEEDED_AT = '2026-12-01T00:00:00.000Z';

describe('buildInboxThreadLastMessageSenderViewFieldsToHide', () => {
  it('should hide only the visible last message sender view fields', () => {
    const viewFieldsToHide = buildInboxThreadLastMessageSenderViewFieldsToHide({
      flatViewFields: [
        {
          universalIdentifier: 'standard-view-sender',
          fieldMetadataUniversalIdentifier: LAST_MESSAGE_SENDER_FIELD,
          isVisible: true,
          updatedAt: SEEDED_AT,
        },
        {
          universalIdentifier: 'channel-view-sender',
          fieldMetadataUniversalIdentifier: LAST_MESSAGE_SENDER_FIELD,
          isVisible: true,
          updatedAt: SEEDED_AT,
        },
        {
          universalIdentifier: 'already-hidden-sender',
          fieldMetadataUniversalIdentifier: LAST_MESSAGE_SENDER_FIELD,
          isVisible: false,
          updatedAt: SEEDED_AT,
        },
        {
          universalIdentifier: 'last-message-text',
          fieldMetadataUniversalIdentifier:
            INBOX_THREAD_FIELDS.lastMessageText.universalIdentifier,
          isVisible: true,
          updatedAt: SEEDED_AT,
        },
      ],
      now: '2026-12-28T00:00:00.000Z',
    });

    expect(viewFieldsToHide).toEqual([
      {
        universalIdentifier: 'standard-view-sender',
        fieldMetadataUniversalIdentifier: LAST_MESSAGE_SENDER_FIELD,
        isVisible: false,
        updatedAt: '2026-12-28T00:00:00.000Z',
      },
      {
        universalIdentifier: 'channel-view-sender',
        fieldMetadataUniversalIdentifier: LAST_MESSAGE_SENDER_FIELD,
        isVisible: false,
        updatedAt: '2026-12-28T00:00:00.000Z',
      },
    ]);
  });
});
