import { createServer, type Server } from 'http';
import { type AddressInfo } from 'net';

import { isUndefined } from '@sniptt/guards';

import { DOCX_MIME_TYPE } from 'src/engine/core-modules/file-text-extraction/constants/docx-mime-type.constant';
import { FILE_TEXT_EXTRACTION_MAX_FILE_SIZE_BYTES } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-max-file-size-bytes.constant';
import { type FileTextExtractionHandlerPayload } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-handler-payload.type';

// unzipper keeps the timers it finds when loaded, so it must load after the real ones are back
jest.useRealTimers();

const runHandler = async (payload: FileTextExtractionHandlerPayload) => {
  const { handler } =
    await import('src/engine/core-modules/file-text-extraction/file-text-extraction.handler');

  return handler({ payload });
};

const FILE_BODY_BY_PATH: Record<string, Buffer> = {
  '/deals.csv': Buffer.from('name,amount\nAcme,100'),
  '/too-large.txt': Buffer.alloc(
    FILE_TEXT_EXTRACTION_MAX_FILE_SIZE_BYTES + 1,
    'a',
  ),
};

describe('file text extraction handler', () => {
  let storageServer: Server;
  let storageUrl: string;

  beforeAll(async () => {
    storageServer = createServer((request, response) => {
      const fileBody = FILE_BODY_BY_PATH[request.url ?? ''];

      if (isUndefined(fileBody)) {
        response.writeHead(403).end();

        return;
      }

      response.writeHead(200).end(fileBody);
    });

    await new Promise<void>((resolve) =>
      storageServer.listen(0, '127.0.0.1', resolve),
    );

    storageUrl = `http://127.0.0.1:${(storageServer.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise((resolve) => storageServer.close(resolve));
  });

  it('should download the file from its presigned url and read it', async () => {
    const result = await runHandler({
      source: { type: 'presignedUrl', presignedUrl: `${storageUrl}/deals.csv` },
      mimeType: 'text/csv',
      offset: 0,
    });

    expect(result).toEqual({
      success: true,
      part: { text: 'name,amount\nAcme,100' },
    });
  });

  it('should read a file sent inline', async () => {
    const result = await runHandler({
      source: {
        type: 'inline',
        base64Content: Buffer.from('Meeting notes').toString('base64'),
      },
      mimeType: 'text/plain',
      offset: 0,
    });

    expect(result).toEqual({ success: true, part: { text: 'Meeting notes' } });
  });

  it('should report a download the storage refuses', async () => {
    const result = await runHandler({
      source: { type: 'presignedUrl', presignedUrl: `${storageUrl}/expired` },
      mimeType: 'text/csv',
      offset: 0,
    });

    expect(result).toMatchObject({
      success: false,
      errorCode: 'FILE_DOWNLOAD_FAILED',
    });
  });

  it('should stop a download above the size limit', async () => {
    const result = await runHandler({
      source: {
        type: 'presignedUrl',
        presignedUrl: `${storageUrl}/too-large.txt`,
      },
      mimeType: 'text/plain',
      offset: 0,
    });

    expect(result).toMatchObject({
      success: false,
      errorCode: 'FILE_TOO_LARGE',
    });
  });

  it('should keep the details of a parser crash out of its result', async () => {
    const result = await runHandler({
      source: {
        type: 'inline',
        base64Content: Buffer.from('not a zip archive').toString('base64'),
      },
      mimeType: DOCX_MIME_TYPE,
      offset: 0,
    });

    expect(result).toEqual({
      success: false,
      errorCode: 'FILE_CONTENT_UNREADABLE',
      errorMessage: 'The content of the file could not be read',
    });
  });
});
