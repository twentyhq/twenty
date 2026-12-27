export const readResponseBodyUpTo = async ({
  body,
  maxSizeBytes,
}: {
  body: ReadableStream<Uint8Array>;
  maxSizeBytes: number;
}): Promise<Uint8Array<ArrayBuffer> | undefined> => {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  for (;;) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    totalBytes += value.byteLength;

    if (totalBytes > maxSizeBytes) {
      await reader.cancel().catch(() => undefined);

      return undefined;
    }

    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;

  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return bytes;
};
