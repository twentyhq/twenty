import { setGlobalProxyFromEnv } from 'http';

import { isNull, isUndefined } from '@sniptt/guards';

import { FILE_TEXT_EXTRACTION_DOWNLOAD_TIMEOUT_MS } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-download-timeout-ms.constant';
import { FILE_TEXT_EXTRACTION_MAX_FILE_SIZE_BYTES } from 'src/engine/core-modules/file-text-extraction/constants/file-text-extraction-max-file-size-bytes.constant';
import { FileTextExtractionError } from 'src/engine/core-modules/file-text-extraction/errors/file-text-extraction.error';

const routeFetchThroughEgressProxy = (egressProxyUrl: string) =>
  setGlobalProxyFromEnv({
    HTTP_PROXY: egressProxyUrl,
    HTTPS_PROXY: egressProxyUrl,
    NO_PROXY: '',
  });

export const downloadFileContentOrThrow = async ({
  url,
  egressProxyUrl,
}: {
  url: string;
  egressProxyUrl?: string;
}): Promise<Buffer> => {
  // A warm environment serves the next invocation, which may carry another token or none
  const restoreProxy = isUndefined(egressProxyUrl)
    ? undefined
    : routeFetchThroughEgressProxy(egressProxyUrl);

  try {
    const response = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(FILE_TEXT_EXTRACTION_DOWNLOAD_TIMEOUT_MS),
    });

    if (!response.ok || isNull(response.body)) {
      throw new FileTextExtractionError(
        `The file could not be downloaded, storage answered ${response.status}`,
        'FILE_DOWNLOAD_FAILED',
      );
    }

    const chunks: Uint8Array[] = [];
    let downloadedByteLength = 0;

    for await (const chunk of response.body) {
      downloadedByteLength += chunk.byteLength;

      if (downloadedByteLength > FILE_TEXT_EXTRACTION_MAX_FILE_SIZE_BYTES) {
        throw new FileTextExtractionError(
          `The file is larger than ${FILE_TEXT_EXTRACTION_MAX_FILE_SIZE_BYTES} bytes`,
          'FILE_TOO_LARGE',
        );
      }

      chunks.push(chunk);
    }

    return Buffer.concat(chunks);
  } catch (error) {
    if (error instanceof FileTextExtractionError) {
      throw error;
    }

    throw new FileTextExtractionError(
      'The file could not be downloaded',
      'FILE_DOWNLOAD_FAILED',
    );
  } finally {
    restoreProxy?.();
  }
};
