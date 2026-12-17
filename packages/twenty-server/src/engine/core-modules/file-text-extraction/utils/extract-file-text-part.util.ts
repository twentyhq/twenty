import { DOCX_MIME_TYPE } from 'src/engine/core-modules/file-text-extraction/constants/docx-mime-type.constant';
import { XLSX_MIME_TYPE } from 'src/engine/core-modules/file-text-extraction/constants/xlsx-mime-type.constant';
import { FileTextExtractionError } from 'src/engine/core-modules/file-text-extraction/errors/file-text-extraction.error';
import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';
import { extractDocxTextPart } from 'src/engine/core-modules/file-text-extraction/utils/extract-docx-text-part.util';
import { extractPdfTextPart } from 'src/engine/core-modules/file-text-extraction/utils/extract-pdf-text-part.util';
import { extractPlainTextPart } from 'src/engine/core-modules/file-text-extraction/utils/extract-plain-text-part.util';
import { extractXlsxTextPart } from 'src/engine/core-modules/file-text-extraction/utils/extract-xlsx-text-part.util';
import { isPlainTextMimeType } from 'src/engine/core-modules/file-text-extraction/utils/is-plain-text-mime-type.util';

export const extractFileTextPart = async ({
  content,
  mimeType,
  offset,
  sheetName,
}: {
  content: Buffer;
  mimeType: string;
  offset: number;
  sheetName?: string;
}): Promise<FileTextPart> => {
  switch (mimeType) {
    case 'application/pdf':
      return extractPdfTextPart({ content, offset });
    case DOCX_MIME_TYPE:
      return extractDocxTextPart({ content, offset });
    case XLSX_MIME_TYPE:
      return extractXlsxTextPart({ content, offset, sheetName });
    default:
      if (isPlainTextMimeType(mimeType)) {
        return extractPlainTextPart({ content, offset });
      }

      throw new FileTextExtractionError(
        `Files of type ${mimeType} cannot be read as text`,
        'UNSUPPORTED_FILE_TYPE',
      );
  }
};
