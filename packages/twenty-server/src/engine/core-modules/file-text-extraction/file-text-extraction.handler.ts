import { FileTextExtractionError } from 'src/engine/core-modules/file-text-extraction/errors/file-text-extraction.error';
import { type FileTextExtractionHandlerPayload } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-handler-payload.type';
import { type FileTextExtractionHandlerResult } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-handler-result.type';
import { downloadFileContentOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/download-file-content-or-throw.util';
import { extractFileTextPartOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/extract-file-text-part-or-throw.util';
import { defineIsolatedFunctionHandler } from 'src/engine/core-modules/isolated-function/utils/define-isolated-function-handler.util';

export const handler = defineIsolatedFunctionHandler(
  async ({
    source,
    mimeType,
    offset,
    sheetName,
  }: FileTextExtractionHandlerPayload): Promise<FileTextExtractionHandlerResult> => {
    try {
      const content =
        source.type === 'inline'
          ? Buffer.from(source.base64Content, 'base64')
          : await downloadFileContentOrThrow({ url: source.presignedUrl });

      const part = await extractFileTextPartOrThrow({
        content,
        mimeType,
        offset,
        sheetName,
      });

      return { success: true, part };
    } catch (error) {
      if (error instanceof FileTextExtractionError) {
        return {
          success: false,
          errorCode: error.code,
          errorMessage: error.message,
        };
      }

      // Parser errors can carry internals, so only the log keeps them
      // oxlint-disable-next-line no-console
      console.error(error);

      return {
        success: false,
        errorCode: 'FILE_CONTENT_UNREADABLE',
        errorMessage: 'The content of the file could not be read',
      };
    }
  },
);
