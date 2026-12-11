import { describe, expect, it } from 'vitest';

import { getWhatsappFilePersonIds } from 'src/logic-functions/utils/get-whatsapp-file-person-ids.util';

const PRIYA_HANDLE = '+33622222222';

const CHANNEL_HANDLE = '+33611111111';

describe('getWhatsappFilePersonIds', () => {
  it('returns the person who sent a received file', () => {
    expect(
      getWhatsappFilePersonIds({
        channelHandle: CHANNEL_HANDLE,
        isGroupChat: false,
        participants: [
          { role: 'FROM', handle: '+33622222222', personId: 'priya-id' },
          { role: 'TO', handle: CHANNEL_HANDLE },
          { role: 'TO', handle: '+33633333333', personId: 'sam-id' },
        ],
      }),
    ).toEqual(['priya-id']);
  });

  it('returns nothing when the sender is not a person in Twenty', () => {
    expect(
      getWhatsappFilePersonIds({
        channelHandle: CHANNEL_HANDLE,
        isGroupChat: false,
        participants: [
          { role: 'FROM', handle: '+33622222222' },
          { role: 'TO', handle: CHANNEL_HANDLE },
          { role: 'TO', handle: '+33633333333', personId: 'sam-id' },
        ],
      }),
    ).toEqual([]);
  });

  it('returns the single recipient of a file the user sent', () => {
    expect(
      getWhatsappFilePersonIds({
        channelHandle: CHANNEL_HANDLE,
        isGroupChat: false,
        participants: [
          { role: 'FROM', handle: CHANNEL_HANDLE },
          { role: 'TO', handle: '+33622222222', personId: 'priya-id' },
        ],
      }),
    ).toEqual(['priya-id']);
  });

  it('returns nothing for a file the user sent to several recipients', () => {
    expect(
      getWhatsappFilePersonIds({
        channelHandle: CHANNEL_HANDLE,
        isGroupChat: false,
        participants: [
          { role: 'FROM', handle: CHANNEL_HANDLE },
          { role: 'TO', handle: '+33622222222', personId: 'priya-id' },
          { role: 'TO', handle: '+33633333333', personId: 'sam-id' },
        ],
      }),
    ).toEqual([]);
  });

  it('returns nothing for a file the user sent to a group, even with one known recipient', () => {
    expect(
      getWhatsappFilePersonIds({
        channelHandle: CHANNEL_HANDLE,
        isGroupChat: true,
        participants: [
          { role: 'FROM', handle: CHANNEL_HANDLE },
          { role: 'TO', handle: PRIYA_HANDLE, personId: 'priya-id' },
        ],
      }),
    ).toEqual([]);
  });
});
