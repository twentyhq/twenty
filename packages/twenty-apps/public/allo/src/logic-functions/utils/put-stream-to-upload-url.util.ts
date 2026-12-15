import { type IncomingMessage, request as requestOverHttp } from 'node:http';
import { request as requestOverHttps } from 'node:https';
import { Readable } from 'node:stream';
import { finished, pipeline } from 'node:stream/promises';
import { type ReadableStream as NodeWebReadableStream } from 'node:stream/web';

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
  const source = Readable.fromWeb(body as NodeWebReadableStream<Uint8Array>);
  const uploadPromise = pipeline(source, request, { signal });

  let response: IncomingMessage;

  try {
    response = await Promise.race([
      responsePromise,
      uploadPromise.then(() => responsePromise),
    ]);
  } catch (error) {
    source.destroy();
    request.destroy();
    await uploadPromise.catch(() => undefined);

    throw error;
  }

  response.resume();

  const statusCode = response.statusCode ?? 0;

  if (statusCode < 200 || statusCode >= 300) {
    const error = new Error(
      `uploading the recording answered HTTP ${statusCode}`,
    );

    source.destroy(error);
    request.destroy(error);
    await Promise.allSettled([uploadPromise, finished(response)]);

    throw error;
  }

  await Promise.all([uploadPromise, finished(response)]);
};
