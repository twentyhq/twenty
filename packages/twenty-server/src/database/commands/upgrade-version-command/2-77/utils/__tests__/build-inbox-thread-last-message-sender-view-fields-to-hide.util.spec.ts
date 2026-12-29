import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { buildInboxThreadLastMessageSenderViewFieldsToHide } from 'src/database/commands/upgrade-version-command/2-77/utils/build-inbox-thread-last-message-sender-view-fields-to-hide.util';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';

const INBOX_THREAD_FIELDS = STANDARD_OBJECTS.inboxThread.fields;

const buildFlatViewField = (overrides: Partial<FlatViewField>) =>
  ({
    fieldMetadataUniversalIdentifier:
      INBOX_THREAD_FIELDS.lastMessageSenderWorkspaceMemberId
        .universalIdentifier,
    isVisible: true,
    ...overrides,
  }) as FlatViewField;

describe('buildInboxThreadLastMessageSenderViewFieldsToHide', () => {
  it('should hide only the visible last message sender view fields', () => {
    const viewFieldsToHide = buildInboxThreadLastMessageSenderViewFieldsToHide({
      flatViewFields: [
        buildFlatViewField({ universalIdentifier: 'standard-view-sender' }),
        buildFlatViewField({ universalIdentifier: 'channel-view-sender' }),
        buildFlatViewField({
          universalIdentifier: 'already-hidden-sender',
          isVisible: false,
        }),
        buildFlatViewField({
          universalIdentifier: 'last-message-text',
          fieldMetadataUniversalIdentifier:
            INBOX_THREAD_FIELDS.lastMessageText.universalIdentifier,
        }),
      ],
      now: '2026-12-28T00:00:00.000Z',
    });

    expect(viewFieldsToHide).toMatchObject([
      {
        universalIdentifier: 'standard-view-sender',
        isVisible: false,
        updatedAt: '2026-12-28T00:00:00.000Z',
      },
      {
        universalIdentifier: 'channel-view-sender',
        isVisible: false,
        updatedAt: '2026-12-28T00:00:00.000Z',
      },
    ]);
    expect(viewFieldsToHide).toHaveLength(2);
  });
});
