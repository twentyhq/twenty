import { type IncomingMessage, request as requestOverHttp } from 'node:http';
import { request as requestOverHttps } from 'node:https';
import { Readable } from 'node:stream';
import { finished, pipeline } from 'node:stream/promises';

import { UploadFailedError } from '@/sdk/logic-function/files/errors/upload-failed.error';

async function* readChunks({
  reader,
  onProgress,
}: {
  reader: ReadableStreamDefaultReader<Uint8Array>;
  onProgress?: (uploadedBytes: number) => void;
}): AsyncGenerator<Uint8Array> {
  let uploadedBytes = 0;

  for (;;) {
    const { done, value } = await reader.read();

    if (done) {
      return;
    }

    yield value;

    uploadedBytes += value.byteLength;
    onProgress?.(uploadedBytes);
  }
}

// node:http streams the body; fetch may buffer a whole file in memory before sending it
export const putStreamToUploadUrlOrThrow = async ({
  body,
  sizeBytes,
  uploadUrl,
  contentType,
  signal,
  onProgress,
}: {
  body: ReadableStream<Uint8Array>;
  sizeBytes: number;
  uploadUrl: string;
  contentType: string;
  signal?: AbortSignal;
  onProgress?: (uploadedBytes: number) => void;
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

  signal?.addEventListener('abort', stopReading, { once: true });

  try {
    // A one-chunk buffer keeps progress close to what the request has sent
    const source = Readable.from(readChunks({ reader, onProgress }), {
      highWaterMark: 1,
    });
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
      const error = new UploadFailedError({ statusCode });

      await stopReading();
      source.destroy(error);
      request.destroy(error);
      await Promise.allSettled([uploadPromise, finished(response)]);

      throw error;
    }

    await Promise.all([uploadPromise, finished(response)]);
  } finally {
    signal?.removeEventListener('abort', stopReading);
  }
};
