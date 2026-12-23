import { describe, expect, it } from 'vitest';

import { mapUnipileMessageToIngestMessage } from 'src/logic-functions/utils/map-unipile-message-to-ingest-message.util';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';

const CHANNEL_HANDLE = 'https://www.facebook.com/ada.lovelace';

const GRACE_HANDLE = 'https://www.facebook.com/grace.hopper';

const SAM_HANDLE = 'https://www.facebook.com/sam.okafor';

const GRACE = {
  id: '17841400000000002',
  display_name: 'Grace Hopper',
  public_identifier: 'grace.hopper',
};

const GRACE_COUNTERPART = { user: GRACE, handle: GRACE_HANDLE };

const buildMessage = (
  overrides: Partial<UnipileMessage> = {},
): UnipileMessage => ({
  id: 'message-1',
  chat_id: 'chat-1',
  sender_id: GRACE.id,
  sender: GRACE,
  text: 'Hello',
  timestamp: '2026-10-28T10:00:00.000Z',
  is_sender: false,
  is_deleted: false,
  is_event: false,
  provider: 'facebook',
  ...overrides,
});

describe('mapUnipileMessageToIngestMessage', () => {
  it('maps a received message from the sender to the channel, under their profile name', () => {
    expect(
      mapUnipileMessageToIngestMessage({
        message: buildMessage(),
        channelHandle: CHANNEL_HANDLE,
        counterparts: [],
      }),
    ).toEqual({
      externalId: 'message-1',
      threadExternalId: 'chat-1',
      text: 'Hello',
      receivedAt: new Date('2026-10-28T10:00:00.000Z'),
      participants: [
        { role: 'FROM', handle: GRACE_HANDLE, displayName: 'Grace Hopper' },
        { role: 'TO', handle: CHANNEL_HANDLE },
      ],
    });
  });

  it('maps a sent message from the channel to the chat counterparts', () => {
    expect(
      mapUnipileMessageToIngestMessage({
        message: buildMessage({ is_sender: true, sender: undefined }),
        channelHandle: CHANNEL_HANDLE,
        counterparts: [GRACE_COUNTERPART],
      })?.participants,
    ).toEqual([
      { role: 'FROM', handle: CHANNEL_HANDLE },
      { role: 'TO', handle: GRACE_HANDLE, displayName: 'Grace Hopper' },
    ]);
  });

  it('addresses a message received in a group to the other members too', () => {
    const sam = { id: '17841400000000003', display_name: 'Sam' };

    expect(
      mapUnipileMessageToIngestMessage({
        message: buildMessage(),
        channelHandle: CHANNEL_HANDLE,
        counterparts: [GRACE_COUNTERPART, { user: sam, handle: SAM_HANDLE }],
      })?.participants,
    ).toEqual([
      { role: 'FROM', handle: GRACE_HANDLE, displayName: 'Grace Hopper' },
      { role: 'TO', handle: CHANNEL_HANDLE },
      { role: 'TO', handle: SAM_HANDLE, displayName: 'Sam' },
    ]);
  });

  it('finds the sender among the chat counterparts when the message carries only their id', () => {
    expect(
      mapUnipileMessageToIngestMessage({
        message: buildMessage({ sender: undefined }),
        channelHandle: CHANNEL_HANDLE,
        counterparts: [GRACE_COUNTERPART],
      })?.participants[0],
    ).toEqual({
      role: 'FROM',
      handle: GRACE_HANDLE,
      displayName: 'Grace Hopper',
    });
  });

  it('skips a message whose sender is only known by their numeric id', () => {
    expect(
      mapUnipileMessageToIngestMessage({
        message: buildMessage({
          sender: undefined,
          sender_id: '17841400000000003',
        }),
        channelHandle: CHANNEL_HANDLE,
        counterparts: [],
      }),
    ).toBeNull();
  });

  it('skips a message whose sender hides their username', () => {
    expect(
      mapUnipileMessageToIngestMessage({
        message: buildMessage({
          sender: { ...GRACE, public_identifier: undefined },
        }),
        channelHandle: CHANNEL_HANDLE,
        counterparts: [],
      }),
    ).toBeNull();
  });

  it('keeps attachment-only messages with an empty text', () => {
    expect(
      mapUnipileMessageToIngestMessage({
        message: buildMessage({
          text: undefined,
          attachments: [
            { id: 'attachment-1', type: 'img', mimetype: 'image/png' },
          ],
        }),
        channelHandle: CHANNEL_HANDLE,
        counterparts: [],
      })?.text,
    ).toBe('');
  });

  it.each([{ is_event: true }, { is_deleted: true }])(
    'skips %o messages',
    (overrides) => {
      expect(
        mapUnipileMessageToIngestMessage({
          message: buildMessage(overrides),
          channelHandle: CHANNEL_HANDLE,
          counterparts: [],
        }),
      ).toBeNull();
    },
  );
});
