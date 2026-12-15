export class StreamSizeLimitExceededError extends Error {
  constructor(maxSizeBytes: number) {
    super(`Attachment is larger than ${maxSizeBytes} bytes`);
    this.name = 'StreamSizeLimitExceededError';
  }
}

export const readStreamWithinSizeLimitOrThrow = async ({
  stream,
  maxSizeBytes,
}: {
  stream: ReadableStream<Uint8Array>;
  maxSizeBytes: number;
}): Promise<Buffer> => {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let sizeBytes = 0;
  let readResult = await reader.read();

  while (!readResult.done) {
    sizeBytes += readResult.value.byteLength;

    if (sizeBytes > maxSizeBytes) {
      await reader.cancel();

      throw new StreamSizeLimitExceededError(maxSizeBytes);
    }

    chunks.push(readResult.value);
    readResult = await reader.read();
  }

  return Buffer.concat(chunks);
};
