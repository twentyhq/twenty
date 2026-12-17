import { type FileTextExtractionSource } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-source.type';

export type FileTextExtractionHandlerPayload = {
  source: FileTextExtractionSource;
  mimeType: string;
  offset: number;
  sheetName?: string;
  egressProxyUrl?: string;
};
