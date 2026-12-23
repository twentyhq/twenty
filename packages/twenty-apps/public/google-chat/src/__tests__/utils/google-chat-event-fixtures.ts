import { type GoogleChatAttachment } from 'src/logic-functions/types/google-chat-attachment.type';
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

const APP_MENTION = {
  type: 'USER_MENTION',
  userMention: { user: { type: 'BOT' } },
};

// Shaped like the events Google sent to a test app on 2026-12-11
export const buildDirectMessageEvent = ({
  text,
  user,
  attachment,
}: {
  text: string;
  user?: Partial<typeof SENDER>;
  attachment?: GoogleChatAttachment[];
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

export const buildStreamStoppedEvent = (
  streamMessageName: string,
): GoogleChatEvent => ({
  chat: {
    user: SENDER,
    systemCommandPayload: {
      systemCommandMetadata: {
        cancelStream: { streamMessage: streamMessageName },
      },
    },
  },
});

export const buildMentionEvent = (question: string): GoogleChatEvent => ({
  chat: {
    user: SENDER,
    messagePayload: {
      space: ROOM_SPACE,
      message: {
        name: 'spaces/AAQA7xHX9I8/messages/lmOxKRGgo3c.lmOxKRGgo3c',
        text: `@Twenty ${question}`,
        argumentText: ` ${question}`,
        annotations: [APP_MENTION],
        thread: { name: 'spaces/AAQA7xHX9I8/threads/lmOxKRGgo3c' },
        space: ROOM_SPACE,
      },
    },
  },
});

export const buildLinkPreviewEvent = ({
  url,
  user,
  mentionsApp = false,
}: {
  url: string;
  user?: Partial<typeof SENDER>;
  mentionsApp?: boolean;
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
        annotations: mentionsApp ? [APP_MENTION] : undefined,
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

export const buildUploadedAttachment = (
  attachment: Partial<GoogleChatAttachment> = {},
): GoogleChatAttachment => ({
  contentName: 'quote.pdf',
  contentType: 'application/pdf',
  source: 'UPLOADED_CONTENT',
  attachmentDataRef: { resourceName: 'ClxzcGFjZXMvNS1WMy1hQUFBQUU' },
  ...attachment,
});

export const buildDriveAttachment = (): GoogleChatAttachment => ({
  contentName: 'Forecast',
  contentType: 'application/vnd.google-apps.spreadsheet',
  source: 'DRIVE_FILE',
  driveDataRef: { driveFileId: '1aBcD' },
});
