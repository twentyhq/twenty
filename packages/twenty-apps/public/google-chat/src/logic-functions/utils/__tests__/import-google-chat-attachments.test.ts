import { isDefined } from 'twenty-sdk/utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import { type GoogleChatInboundAttachment } from 'src/logic-functions/types/google-chat-inbound-attachment.type';
import { importGoogleChatAttachments } from 'src/logic-functions/utils/import-google-chat-attachments';

type FileUploadSelection = {
  createFileUpload?: { __args: { filename: string } };
};

const holder = vi.hoisted(
  (): {
    mutation?: (selection: FileUploadSelection) => Promise<object>;
  } => ({}),
);

vi.mock('twenty-client-sdk/metadata', () => ({
  MetadataApiClient: class {
    mutation = (selection: FileUploadSelection) => holder.mutation?.(selection);
  },
}));

const buildAttachment = (
  attachment: Partial<GoogleChatInboundAttachment> = {},
): GoogleChatInboundAttachment => ({
  fileName: 'quote.pdf',
  contentType: 'application/pdf',
  isDriveFile: false,
  mediaResourceName: 'file',
  ...attachment,
});

const importAttachments = (attachments: GoogleChatInboundAttachment[]) =>
  importGoogleChatAttachments({
    accessToken: 'access-token',
    attachments,
    deadlineAtMs: Date.now() + 60_000,
  });

describe('importing Google Chat attachments', () => {
  const uploadedFileNames: string[] = [];

  beforeEach(() => {
    uploadedFileNames.length = 0;
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    holder.mutation = async (selection) => {
      if (isDefined(selection.createFileUpload)) {
        const { filename } = selection.createFileUpload.__args;

        uploadedFileNames.push(filename);

        return {
          createFileUpload: {
            fileId: `file-${uploadedFileNames.length}`,
            uploadUrl: 'https://files.twenty.example/upload',
            contentType: 'application/pdf',
          },
        };
      }

      return {
        completeFileUpload: { id: `file-${uploadedFileNames.length}` },
      };
    };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('downloads an uploaded file and stores it for the agent', async () => {
    const apiCalls = stubGoogleChatApi({
      mediaResponses: { file: () => new Response(new Uint8Array([1, 2])) },
    });

    expect(await importAttachments([buildAttachment()])).toEqual({
      attachments: [{ fileId: 'file-1', filename: 'quote.pdf' }],
      refusedFiles: [],
    });
    expect(
      apiCalls.map(({ httpMethod, path }) => `${httpMethod} ${path}`),
    ).toEqual(['GET media/file', 'PUT /upload']);
  });

  it('stores a file under a name that carries the extension of its type', async () => {
    stubGoogleChatApi({
      mediaResponses: { file: () => new Response(new Uint8Array([1])) },
    });

    await importAttachments([
      buildAttachment({ fileName: 'Screenshot', contentType: 'image/png' }),
      buildAttachment({ fileName: 'Photo.JPG', contentType: 'image/jpeg' }),
    ]);

    expect(uploadedFileNames).toEqual(['Screenshot.png', 'Photo.JPG']);
  });

  it('refuses Google Drive files and unsupported types without downloading them', async () => {
    const apiCalls = stubGoogleChatApi();

    expect(
      await importAttachments([
        buildAttachment({
          fileName: 'Forecast',
          isDriveFile: true,
          mediaResourceName: undefined,
        }),
        buildAttachment({ fileName: 'data.xlsx', contentType: 'text/csv' }),
        buildAttachment({ fileName: 'x', contentType: undefined }),
        buildAttachment({ mediaResourceName: undefined }),
      ]),
    ).toEqual({
      attachments: [],
      refusedFiles: [
        { fileName: 'Forecast', reason: 'DRIVE_FILE' },
        { fileName: 'data.xlsx', reason: 'UNSUPPORTED_TYPE' },
        { fileName: 'x', reason: 'UNSUPPORTED_TYPE' },
        { fileName: 'quote.pdf', reason: 'UNREADABLE' },
      ],
    });
    expect(apiCalls).toEqual([]);
  });

  it('refuses a file that is too large or that could not be downloaded or stored', async () => {
    stubGoogleChatApi({
      fileUploadStatus: 500,
      mediaResponses: {
        large: () =>
          new Response(new Uint8Array([1]), {
            headers: { 'content-length': String(11 * 1024 * 1024) },
          }),
        missing: () => new Response(null, { status: 404 }),
        file: () => new Response(new Uint8Array([1])),
      },
    });

    const { attachments, refusedFiles } = await importAttachments([
      buildAttachment({ mediaResourceName: 'large' }),
      buildAttachment({ mediaResourceName: 'missing' }),
      buildAttachment(),
    ]);

    expect(attachments).toEqual([]);
    expect(refusedFiles.map(({ reason }) => reason)).toEqual([
      'TOO_LARGE',
      'UNREADABLE',
      'UNREADABLE',
    ]);
  });

  it('reads at most ten files of a message', async () => {
    stubGoogleChatApi({
      mediaResponses: { file: () => new Response(new Uint8Array([1])) },
    });

    const { attachments, refusedFiles } = await importAttachments(
      Array.from({ length: 11 }, () => buildAttachment()),
    );

    expect(attachments).toHaveLength(10);
    expect(refusedFiles).toEqual([
      { fileName: 'quote.pdf', reason: 'TOO_MANY' },
    ]);
  });
});
