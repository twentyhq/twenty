import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import { uploadFileToAgentChatOrThrow } from 'src/logic-functions/utils/upload-file-to-agent-chat-or-throw';

const mutation = vi.hoisted(() =>
  vi.fn(async (selection: object) =>
    'createFileUpload' in selection
      ? {
          createFileUpload: {
            fileId: 'file-1',
            uploadUrl: 'https://files.twenty.example/upload',
            contentType: 'application/pdf',
          },
        }
      : { completeFileUpload: { id: 'file-1' } },
  ),
);

vi.mock('twenty-client-sdk/metadata', () => ({
  MetadataApiClient: class {
    mutation = mutation;
  },
}));

const upload = () =>
  uploadFileToAgentChatOrThrow({
    metadataClient: new MetadataApiClient(),
    fileName: 'quote.pdf',
    bytes: new Uint8Array([1, 2, 3]),
    timeoutMs: 1000,
  });

describe('uploading a file for the agent', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    mutation.mockClear();
  });

  it('declares the file, sends its bytes and returns the id of the stored file', async () => {
    const apiCalls = stubGoogleChatApi();

    expect(await upload()).toBe('file-1');
    expect(mutation).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        createFileUpload: expect.objectContaining({
          __args: { filename: 'quote.pdf', size: 3, fileFolder: 'AgentChat' },
        }),
      }),
    );
    expect(apiCalls).toEqual([
      expect.objectContaining({ httpMethod: 'PUT', path: '/upload' }),
    ]);
  });

  it('fails without completing the upload when the storage refuses the bytes', async () => {
    stubGoogleChatApi({ fileUploadStatus: 403 });

    await expect(upload()).rejects.toThrow('upload failed with status 403');
    expect(mutation).toHaveBeenCalledTimes(1);
  });
});
