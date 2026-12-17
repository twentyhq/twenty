import { type FileTextExtractionErrorCode } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-error-code.type';
import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';

export type FileTextExtractionHandlerResult =
  | { success: true; part: FileTextPart }
  | {
      success: false;
      errorCode: FileTextExtractionErrorCode;
      errorMessage: string;
    };
