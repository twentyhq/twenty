import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import { importGoogleChatAttachmentsAndReport } from 'src/logic-functions/utils/import-google-chat-attachments-and-report';

vi.mock('twenty-client-sdk/metadata', () => ({
  MetadataApiClient: class {
    constructor() {
      throw new Error('metadata API is not configured');
    }
  },
}));

describe('importing Google Chat attachments and reporting the refused ones', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('sends nothing for a message without files', async () => {
    const apiCalls = stubGoogleChatApi();

    expect(
      await importGoogleChatAttachmentsAndReport({
        accessToken: 'access-token',
        replyTarget: { spaceName: 'spaces/5-V3-aAAAAE', threadName: undefined },
        attachments: [],
        deadlineAtMs: Date.now() + 60_000,
      }),
    ).toEqual({ attachments: [], refusedFiles: [] });
    expect(apiCalls).toEqual([]);
  });

  it('reports every file as unreadable when the import itself fails', async () => {
    const apiCalls = stubGoogleChatApi();

    expect(
      await importGoogleChatAttachmentsAndReport({
        accessToken: 'access-token',
        replyTarget: { spaceName: 'spaces/5-V3-aAAAAE', threadName: undefined },
        attachments: [
          {
            fileName: 'quote.pdf',
            contentType: 'application/pdf',
            isDriveFile: false,
            mediaResourceName: 'file',
          },
          {
            fileName: 'photo.png',
            contentType: 'image/png',
            isDriveFile: false,
            mediaResourceName: 'photo',
          },
        ],
        deadlineAtMs: Date.now() + 60_000,
      }),
    ).toEqual({
      attachments: [],
      refusedFiles: [
        { fileName: 'quote.pdf', reason: 'UNREADABLE' },
        { fileName: 'photo.png', reason: 'UNREADABLE' },
      ],
    });
    expect(apiCalls.map(({ body }) => body.text)).toEqual([
      [
        'I could not read some of the files you sent:',
        '- `quote.pdf`: the file could not be loaded. Try sending it again.',
        '- `photo.png`: the file could not be loaded. Try sending it again.',
      ].join('\n'),
    ]);
  });
});
