import { afterEach, describe, expect, it, vi } from 'vitest';

import { stubGoogleChatApi } from 'src/__tests__/utils/stub-google-chat-api';
import { GOOGLE_CHAT_ATTACHMENT_MAX_SIZE_BYTES } from 'src/logic-functions/constants/google-chat-attachment-max-size-bytes';
import { downloadGoogleChatAttachment } from 'src/logic-functions/utils/download-google-chat-attachment';

const MEDIA_RESOURCE_NAME = 'spaces/5-V3-aAAAAE/attachments/ClxzcGFjZXM=';

const download = (mediaResourceName = MEDIA_RESOURCE_NAME) =>
  downloadGoogleChatAttachment({
    accessToken: 'access-token',
    mediaResourceName,
  });

describe('downloading a Google Chat attachment', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('downloads an uploaded file from the media API', async () => {
    const apiCalls = stubGoogleChatApi({
      mediaResponses: {
        [encodeURI(MEDIA_RESOURCE_NAME).replace('=', '%3D')]: () =>
          new Response(new Uint8Array([1, 2, 3])),
      },
    });

    expect(await download()).toEqual({
      success: true,
      bytes: new Uint8Array([1, 2, 3]),
    });
    expect(apiCalls).toEqual([
      expect.objectContaining({ httpMethod: 'GET', query: { alt: 'media' } }),
    ]);
  });

  it('refuses a file that announces a size over the limit', async () => {
    stubGoogleChatApi({
      mediaResponses: {
        file: () =>
          new Response(new Uint8Array([1]), {
            headers: {
              'content-length': String(
                GOOGLE_CHAT_ATTACHMENT_MAX_SIZE_BYTES + 1,
              ),
            },
          }),
      },
    });

    expect(await download('file')).toEqual({
      success: false,
      reason: 'TOO_LARGE',
    });
  });

  it('stops reading a file that grows over the limit', async () => {
    stubGoogleChatApi({
      mediaResponses: {
        file: () =>
          new Response(
            new ReadableStream({
              pull: (controller) =>
                controller.enqueue(new Uint8Array(1024 * 1024)),
            }),
          ),
      },
    });

    expect(await download('file')).toEqual({
      success: false,
      reason: 'TOO_LARGE',
    });
  });

  it('reports a file Google Chat refuses to serve', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    stubGoogleChatApi({
      mediaResponses: { file: () => new Response(null, { status: 403 }) },
    });

    expect(await download('file')).toEqual({
      success: false,
      reason: 'DOWNLOAD_FAILED',
    });
  });

  it.each(['../spaces/AAQA/messages', 'a/../../b', 'a//b', '', 'a/./b'])(
    'never calls Google for the resource name "%s"',
    async (mediaResourceName) => {
      const apiCalls = stubGoogleChatApi();

      expect(await download(mediaResourceName)).toEqual({
        success: false,
        reason: 'DOWNLOAD_FAILED',
      });
      expect(apiCalls).toEqual([]);
    },
  );

  it('keeps a resource name with reserved characters inside the media path', async () => {
    const apiCalls = stubGoogleChatApi();

    await download('file?alt=json#x');

    expect(apiCalls[0]).toMatchObject({
      path: 'media/file%3Falt%3Djson%23x',
      query: { alt: 'media' },
    });
  });
});
