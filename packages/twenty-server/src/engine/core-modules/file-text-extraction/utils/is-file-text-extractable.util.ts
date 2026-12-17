import { DOCX_MIME_TYPE } from 'src/engine/core-modules/file-text-extraction/constants/docx-mime-type.constant';
import { XLSX_MIME_TYPE } from 'src/engine/core-modules/file-text-extraction/constants/xlsx-mime-type.constant';
import { isPlainTextMimeType } from 'src/engine/core-modules/file-text-extraction/utils/is-plain-text-mime-type.util';

export const isFileTextExtractable = (mimeType: string): boolean => {
  switch (mimeType) {
    case 'application/pdf':
    case DOCX_MIME_TYPE:
    case XLSX_MIME_TYPE:
      return true;
    default:
      return isPlainTextMimeType(mimeType);
  }
};
