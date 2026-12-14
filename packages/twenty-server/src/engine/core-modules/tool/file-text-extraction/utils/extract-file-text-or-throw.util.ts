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
  offset = 0,
}: {
  buffer: Buffer;
  mimeType: string;
  offset?: number;
}): Promise<{ text: string; nextOffset?: number } | undefined> => {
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

  if (offset >= text.length) {
    throw new FileTextExtractionException({
      message: `The offset is past the end of the file, which holds ${text.length} characters`,
      code: FileTextExtractionExceptionCode.FILE_CONTENT_UNREADABLE,
    });
  }

  const remainingText = text.slice(offset);
  // encodeInto stops before a character that does not fit, so a part never ends in the middle of one
  const { read: partLength } = new TextEncoder().encodeInto(
    remainingText,
    new Uint8Array(FILE_TEXT_MAX_BYTES),
  );

  if (partLength === remainingText.length) {
    return { text: remainingText };
  }

  return {
    text: remainingText.slice(0, partLength),
    nextOffset: offset + partLength,
  };
};
