import { LINKEDIN_ATTACHMENT_MAX_SIZE_BYTES } from 'src/constants/linkedin-attachment-max-size-bytes.constant';
import { readStreamWithinSizeLimitOrThrow } from 'src/utils/read-stream-within-size-limit.util';

export const downloadTwentyFile = async ({
  url,
  deadlineAtMs,
}: {
  url: string;
  deadlineAtMs: number;
}): Promise<Buffer> => {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(Math.max(deadlineAtMs - Date.now(), 1)),
  });

  if (!response.ok || response.body === null) {
    throw new Error(`download failed with status ${response.status}`);
  }

  return readStreamWithinSizeLimitOrThrow({
    stream: response.body,
    maxSizeBytes: LINKEDIN_ATTACHMENT_MAX_SIZE_BYTES,
  });
};
