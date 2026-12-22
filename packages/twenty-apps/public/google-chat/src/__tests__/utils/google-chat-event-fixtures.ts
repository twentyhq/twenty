import { type GoogleChatEvent } from 'src/logic-functions/types/google-chat-event.type';

const SENDER = {
  name: 'users/115509827760933330055',
  displayName: 'Ada Lovelace',
  email: 'ada@acme.example',
  type: 'HUMAN',
  domainId: '10bst6t',
};

const DIRECT_MESSAGE_SPACE = {
  name: 'spaces/5-V3-aAAAAE',
  type: 'DM',
  singleUserBotDm: true,
  spaceType: 'DIRECT_MESSAGE',
};

const ROOM_SPACE = {
  name: 'spaces/AAQA7xHX9I8',
  type: 'ROOM',
  displayName: 'Chat app test',
  spaceType: 'SPACE',
  customer: 'customers/C010bst6t',
};

// Shaped like the events Google sent to a test app on 2026-12-11
export const buildDirectMessageEvent = ({
  text,
  user,
  attachment,
}: {
  text: string;
  user?: Partial<typeof SENDER>;
  attachment?: object[];
}): GoogleChatEvent => ({
  chat: {
    user: { ...SENDER, ...user },
    messagePayload: {
      space: DIRECT_MESSAGE_SPACE,
      message: {
        name: 'spaces/5-V3-aAAAAE/messages/Xy-Bl2clKhc.Xy-Bl2clKhc',
        text,
        argumentText: text,
        thread: { name: 'spaces/5-V3-aAAAAE/threads/Xy-Bl2clKhc' },
        space: DIRECT_MESSAGE_SPACE,
        attachment,
      },
    },
  },
});

export const buildMentionEvent = (
  question: string,
  matchedUrl?: { url: string },
): GoogleChatEvent => ({
  chat: {
    user: SENDER,
    messagePayload: {
      space: ROOM_SPACE,
      message: {
        name: 'spaces/AAQA7xHX9I8/messages/lmOxKRGgo3c.lmOxKRGgo3c',
        text: `@Twenty ${question}`,
        argumentText: ` ${question}`,
        annotations: [
          { type: 'USER_MENTION', userMention: { user: { type: 'BOT' } } },
        ],
        matchedUrl,
        thread: { name: 'spaces/AAQA7xHX9I8/threads/lmOxKRGgo3c' },
        space: ROOM_SPACE,
      },
    },
  },
});

export const buildLinkPreviewEvent = ({
  url,
  user,
}: {
  url: string;
  user?: Partial<typeof SENDER>;
}): GoogleChatEvent => ({
  chat: {
    user: { ...SENDER, ...user },
    messagePayload: {
      space: ROOM_SPACE,
      message: {
        name: 'spaces/AAQA7xHX9I8/messages/pQ3nWk8sT1c.pQ3nWk8sT1c',
        text: `Have a look at ${url}`,
        argumentText: `Have a look at ${url}`,
        thread: { name: 'spaces/AAQA7xHX9I8/threads/pQ3nWk8sT1c' },
        space: ROOM_SPACE,
        matchedUrl: { url },
      },
    },
  },
});

export const buildAddedToSpaceEvent = (
  space: 'DIRECT_MESSAGE' | 'SPACE',
): GoogleChatEvent => ({
  chat: {
    user: SENDER,
    addedToSpacePayload: {
      space: space === 'SPACE' ? ROOM_SPACE : DIRECT_MESSAGE_SPACE,
    },
  },
});

export const buildRemovedFromSpaceEvent = (): GoogleChatEvent => ({
  chat: {
    user: SENDER,
    removedFromSpacePayload: { space: ROOM_SPACE },
  },
});
