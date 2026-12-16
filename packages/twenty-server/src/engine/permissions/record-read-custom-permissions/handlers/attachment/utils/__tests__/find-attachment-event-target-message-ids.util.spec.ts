import { type ObjectRecordEvent } from 'twenty-shared/database-events';

import { findAttachmentEventTargetMessageIds } from 'src/engine/permissions/record-read-custom-permissions/handlers/attachment/utils/find-attachment-event-target-message-ids.util';

const buildUpdateEvent = ({
  before,
  after,
}: {
  before: object;
  after: object;
}): ObjectRecordEvent => ({
  eventId: 'event-1',
  recordId: 'attachment-1',
  properties: { before, after, updatedFields: [], diff: {} },
});

describe('findAttachmentEventTargetMessageIds', () => {
  it('should read the target of both snapshots', () => {
    expect(
      findAttachmentEventTargetMessageIds(
        buildUpdateEvent({
          before: { targetMessageId: 'message-1' },
          after: { targetMessageId: null },
        }),
      ),
    ).toEqual(['message-1', null]);
  });

  it('should tell an attachment without message from one whose target is not in the event', () => {
    expect(
      findAttachmentEventTargetMessageIds({
        eventId: 'event-1',
        recordId: 'attachment-1',
        properties: { after: { name: 'quote.pdf' } },
      }),
    ).toEqual([undefined]);
  });
});
