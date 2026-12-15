import { type IncomingMessage, request as requestOverHttp } from 'node:http';
import { request as requestOverHttps } from 'node:https';
import { Readable } from 'node:stream';
import { finished, pipeline } from 'node:stream/promises';

import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';

async function* readChunks(
  reader: ReadableStreamDefaultReader<Uint8Array>,
): AsyncGenerator<Uint8Array> {
  for (;;) {
    const { done, value } = await reader.read();

    if (done) {
      return;
    }

    yield value;
  }
}

// TODO(ehconitin): use putStreamToUploadUrlOrThrow from twenty-sdk once #33381 is released
// Same as the call recorder: node:http streams the body, where fetch may buffer a whole recording in memory
export const putStreamToUploadUrlOrThrow = async ({
  body,
  sizeBytes,
  uploadUrl,
  contentType,
  signal,
}: {
  body: ReadableStream<Uint8Array>;
  sizeBytes: number;
  uploadUrl: string;
  contentType: string;
  signal: AbortSignal;
}): Promise<void> => {
  const url = new URL(uploadUrl);
  const request = (
    url.protocol === 'http:' ? requestOverHttp : requestOverHttps
  )(url, {
    method: 'PUT',
    headers: { 'Content-Type': contentType, 'Content-Length': sizeBytes },
    signal,
  });
  const responsePromise = new Promise<IncomingMessage>((resolve, reject) => {
    request.once('response', resolve);
    request.once('error', reject);
  });
  const reader = body.getReader();
  // Destroying the source waits for a pending read, so a stalled download is cancelled first
  const stopReading = () => reader.cancel().catch(() => undefined);

  signal.addEventListener('abort', stopReading, { once: true });

  try {
    const source = Readable.from(readChunks(reader));
    const uploadPromise = pipeline(source, request, { signal });

    const response = await Promise.race([
      responsePromise,
      uploadPromise.then(() => responsePromise),
    ]).catch(async (error: unknown) => {
      await stopReading();
      source.destroy();
      request.destroy();
      await uploadPromise.catch(() => undefined);

      throw error;
    });

    response.resume();

    const statusCode = response.statusCode ?? 0;

    if (statusCode < 200 || statusCode >= 300) {
      const error = new AlloSyncError({
        message: `uploading the recording answered HTTP ${statusCode}`,
      });

      await stopReading();
      source.destroy(error);
      request.destroy(error);
      await Promise.allSettled([uploadPromise, finished(response)]);

      throw error;
    }

    await Promise.all([uploadPromise, finished(response)]);
  } finally {
    signal.removeEventListener('abort', stopReading);
  }
};
