import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/file-text-extraction/exceptions/file-text-extraction.exception';
import { type FileTextExtractionHandlerResult } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-handler-result.type';
import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';

export const getFileTextPartOrThrow = (
  handlerResult: FileTextExtractionHandlerResult,
): FileTextPart => {
  if (!handlerResult.success) {
    throw new FileTextExtractionException(
      handlerResult.errorMessage,
      FileTextExtractionExceptionCode[handlerResult.errorCode],
    );
  }

  return handlerResult.part;
};
