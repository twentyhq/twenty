import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { FILE_TEXT_MAX_BYTES } from 'src/engine/core-modules/tool/file-text-extraction/constants/file-text-max-bytes.constant';
import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/tool/file-text-extraction/exceptions/file-text-extraction.exception';
import { extractDocxTextOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/extract-docx-text-or-throw.util';
import { extractPdfTextOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/extract-pdf-text-or-throw.util';
import { extractPptxTextOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/extract-pptx-text-or-throw.util';
import { extractXlsxTextOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/extract-xlsx-text-or-throw.util';
import { truncateHeadTail } from 'src/engine/core-modules/tool/utils/truncate-head-tail.util';

const extractFullFileTextOrThrow = async ({
  buffer,
  mimeType,
}: {
  buffer: Buffer;
  mimeType: string;
}): Promise<string | undefined> => {
  switch (mimeType) {
    case 'application/pdf':
      return extractPdfTextOrThrow(buffer);
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      return extractDocxTextOrThrow(buffer);
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      return extractPptxTextOrThrow(buffer);
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
      return extractXlsxTextOrThrow(buffer);
    case 'application/json':
      return buffer.toString('utf-8');
    default:
      return mimeType.startsWith('text/')
        ? buffer.toString('utf-8')
        : undefined;
  }
};

export const extractFileTextOrThrow = async ({
  buffer,
  mimeType,
}: {
  buffer: Buffer;
  mimeType: string;
}): Promise<string | undefined> => {
  const text = await extractFullFileTextOrThrow({ buffer, mimeType });

  if (!isDefined(text)) {
    return undefined;
  }

  if (!isNonEmptyString(text.trim())) {
    throw new FileTextExtractionException({
      message:
        'The file holds no text, it may only hold images or scanned pages',
      code: FileTextExtractionExceptionCode.FILE_CONTENT_UNREADABLE,
    });
  }

  return truncateHeadTail({
    text,
    maxBytes: FILE_TEXT_MAX_BYTES,
    guidance: 'Tell the user that the middle of the file was left out.',
  });
};
