import { type FileTextExtractionErrorCode } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-error-code.type';

// Thrown inside the isolated handler, which cannot load CustomException
export class FileTextExtractionError extends Error {
  readonly code: FileTextExtractionErrorCode;

  constructor(message: string, code: FileTextExtractionErrorCode) {
    super(message);
    this.name = 'FileTextExtractionError';
    this.code = code;
  }
}
