import { describe, expect, it } from 'vitest';

import { getLinkedinFilePersonIds } from 'src/logic-functions/utils/get-linkedin-file-person-ids.util';

const CHANNEL_HANDLE = 'https://www.linkedin.com/in/me';

describe('getLinkedinFilePersonIds', () => {
  it('returns the person who sent a received file', () => {
    expect(
      getLinkedinFilePersonIds({
        channelHandle: CHANNEL_HANDLE,
        isGroupChat: false,
        participants: [
          {
            role: 'FROM',
            handle: 'https://www.linkedin.com/in/priya',
            personId: 'priya-id',
          },
          { role: 'TO', handle: CHANNEL_HANDLE },
          {
            role: 'TO',
            handle: 'https://www.linkedin.com/in/sam',
            personId: 'sam-id',
          },
        ],
      }),
    ).toEqual(['priya-id']);
  });

  it('returns nothing when the sender is not a person in Twenty', () => {
    expect(
      getLinkedinFilePersonIds({
        channelHandle: CHANNEL_HANDLE,
        isGroupChat: false,
        participants: [
          { role: 'FROM', handle: 'https://www.linkedin.com/in/priya' },
          { role: 'TO', handle: CHANNEL_HANDLE },
          {
            role: 'TO',
            handle: 'https://www.linkedin.com/in/sam',
            personId: 'sam-id',
          },
        ],
      }),
    ).toEqual([]);
  });

  it('returns the single recipient of a file the user sent', () => {
    expect(
      getLinkedinFilePersonIds({
        channelHandle: CHANNEL_HANDLE,
        isGroupChat: false,
        participants: [
          { role: 'FROM', handle: CHANNEL_HANDLE },
          {
            role: 'TO',
            handle: 'https://www.linkedin.com/in/priya',
            personId: 'priya-id',
          },
        ],
      }),
    ).toEqual(['priya-id']);
  });

  it('returns nothing for a file the user sent to several recipients', () => {
    expect(
      getLinkedinFilePersonIds({
        channelHandle: CHANNEL_HANDLE,
        isGroupChat: false,
        participants: [
          { role: 'FROM', handle: CHANNEL_HANDLE },
          {
            role: 'TO',
            handle: 'https://www.linkedin.com/in/priya',
            personId: 'priya-id',
          },
          {
            role: 'TO',
            handle: 'https://www.linkedin.com/in/sam',
            personId: 'sam-id',
          },
        ],
      }),
    ).toEqual([]);
  });

  it('returns nothing for a file the user sent to a group, even with one known recipient', () => {
    expect(
      getLinkedinFilePersonIds({
        channelHandle: CHANNEL_HANDLE,
        isGroupChat: true,
        participants: [
          { role: 'FROM', handle: CHANNEL_HANDLE },
          {
            role: 'TO',
            handle: 'https://www.linkedin.com/in/priya',
            personId: 'priya-id',
          },
        ],
      }),
    ).toEqual([]);
  });
});
