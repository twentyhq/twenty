import { isNonEmptyString } from '@sniptt/guards';

import { FILE_TEXT_PART_MAX_BYTE_LENGTH } from 'src/engine/core-modules/file-text-extraction/constants/file-text-part-max-byte-length.constant';
import { FileTextExtractionError } from 'src/engine/core-modules/file-text-extraction/errors/file-text-extraction.error';
import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';
import { truncateTextToByteLength } from 'src/engine/core-modules/file-text-extraction/utils/truncate-text-to-byte-length.util';

export const extractPlainTextPartOrThrow = ({
  content,
  offset,
}: {
  content: Buffer;
  offset: number;
}): FileTextPart => {
  const text = content.toString('utf-8');

  if (!isNonEmptyString(text.trim())) {
    throw new FileTextExtractionError(
      'The file holds no text',
      'FILE_HAS_NO_TEXT',
    );
  }

  if (offset >= text.length) {
    throw new FileTextExtractionError(
      `Offset ${offset} is past the end of the file, which holds ${text.length} characters`,
      'OFFSET_OUT_OF_RANGE',
    );
  }

  const remainingText = text.slice(offset);
  const partText = truncateTextToByteLength({
    text: remainingText,
    maxByteLength: FILE_TEXT_PART_MAX_BYTE_LENGTH,
  });

  if (partText.length === remainingText.length) {
    return { text: partText };
  }

  return { text: partText, nextOffset: offset + partText.length };
};
