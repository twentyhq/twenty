import { describe, expect, it } from 'vitest';

import {
  buildAddedToSpaceEvent,
  buildDirectMessageEvent,
  buildDriveAttachment,
  buildLinkPreviewEvent,
  buildMentionEvent,
  buildRemovedFromSpaceEvent,
  buildStreamStoppedEvent,
  buildUploadedAttachment,
} from 'src/__tests__/utils/google-chat-event-fixtures';
import { parseGoogleChatEvent } from 'src/logic-functions/utils/parse-google-chat-event';

describe('parsing a Google Chat event', () => {
  it('reads a direct message and replies outside its thread', () => {
    expect(
      parseGoogleChatEvent(buildDirectMessageEvent({ text: ' hello ' })),
    ).toEqual({
      kind: 'MESSAGE',
      sender: {
        googleChatUserId: 'users/115509827760933330055',
        displayName: 'Ada Lovelace',
        email: 'ada@acme.example',
        domainId: '10bst6t',
      },
      replyTarget: { spaceName: 'spaces/5-V3-aAAAAE', threadName: undefined },
      messageName: 'spaces/5-V3-aAAAAE/messages/Xy-Bl2clKhc.Xy-Bl2clKhc',
      text: 'hello',
      isDirectMessage: true,
      attachments: [],
    });
  });

  it('drops the mention of the app and replies in the thread of a space message', () => {
    expect(
      parseGoogleChatEvent(buildMentionEvent('open deals?')),
    ).toMatchObject({
      kind: 'MESSAGE',
      text: 'open deals?',
      isDirectMessage: false,
      replyTarget: {
        spaceName: 'spaces/AAQA7xHX9I8',
        threadName: 'spaces/AAQA7xHX9I8/threads/lmOxKRGgo3c',
      },
    });
  });

  it('reads a link pasted in a space as a link to preview, unless the app is addressed', () => {
    const url = 'https://acme.twenty.example/object/person/1';

    expect(parseGoogleChatEvent(buildLinkPreviewEvent({ url }))).toMatchObject({
      kind: 'MESSAGE',
      linkPreviewUrl: url,
      replyTarget: { threadName: 'spaces/AAQA7xHX9I8/threads/pQ3nWk8sT1c' },
    });
    expect(
      parseGoogleChatEvent(buildLinkPreviewEvent({ url, mentionsApp: true })),
    ).toMatchObject({ kind: 'MESSAGE', linkPreviewUrl: undefined });
  });

  it('reads an uploaded file with the name the media API serves it under', () => {
    expect(
      parseGoogleChatEvent(
        buildDirectMessageEvent({
          text: 'summarize',
          attachment: [buildUploadedAttachment({ contentType: 'Image/PNG' })],
        }),
      ),
    ).toMatchObject({
      attachments: [
        {
          fileName: 'quote.pdf',
          contentType: 'image/png',
          isDriveFile: false,
          mediaResourceName: 'ClxzcGFjZXMvNS1WMy1hQUFBQUU',
        },
      ],
    });
  });

  it('reads a Google Drive file as one it cannot download', () => {
    expect(
      parseGoogleChatEvent(
        buildDirectMessageEvent({
          text: 'summarize',
          attachment: [buildDriveAttachment()],
        }),
      ),
    ).toMatchObject({
      attachments: [
        {
          fileName: 'Forecast',
          isDriveFile: true,
          mediaResourceName: undefined,
        },
      ],
    });
  });

  it('reads the app being added to a space', () => {
    expect(
      parseGoogleChatEvent(buildAddedToSpaceEvent('DIRECT_MESSAGE')),
    ).toMatchObject({
      kind: 'ADDED_TO_SPACE',
      isDirectMessage: true,
      replyTarget: { spaceName: 'spaces/5-V3-aAAAAE' },
    });
  });

  it('reads the app being removed from a space', () => {
    expect(parseGoogleChatEvent(buildRemovedFromSpaceEvent())).toMatchObject({
      kind: 'REMOVED_FROM_SPACE',
      spaceName: 'spaces/AAQA7xHX9I8',
    });
  });

  it('reads the sender pressing Stop on a streamed reply', () => {
    expect(
      parseGoogleChatEvent(
        buildStreamStoppedEvent('spaces/5-V3-aAAAAE/streamMessages/stream'),
      ),
    ).toMatchObject({
      kind: 'STREAM_STOPPED',
      streamMessageName: 'spaces/5-V3-aAAAAE/streamMessages/stream',
    });
  });

  it('ignores events that are not from a person or carry nothing to answer', () => {
    expect(
      parseGoogleChatEvent(
        buildDirectMessageEvent({ text: 'hello', user: { type: 'BOT' } }),
      ),
    ).toBeUndefined();
    expect(parseGoogleChatEvent({ chat: {} })).toBeUndefined();
    expect(parseGoogleChatEvent(undefined)).toBeUndefined();
  });
});
