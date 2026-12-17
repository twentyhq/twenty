import { isUndefined } from '@sniptt/guards';
import { SaxesParser, type SaxesTagPlain } from 'saxes';
import { StringDecoder } from 'string_decoder';
import { type File as ZipEntry } from 'unzipper';

import { FileTextExtractionError } from 'src/engine/core-modules/file-text-extraction/errors/file-text-extraction.error';

export const parseOfficeDocumentEntryOrThrow = async ({
  entry,
  onOpenTag,
  onCloseTag,
  onText,
  shouldStop = () => false,
}: {
  entry: ZipEntry;
  onOpenTag?: (tag: SaxesTagPlain) => void;
  onCloseTag?: (tag: SaxesTagPlain) => void;
  onText?: (text: string) => void;
  shouldStop?: () => boolean;
}): Promise<void> => {
  const parser = new SaxesParser();
  const decoder = new StringDecoder('utf8');

  if (!isUndefined(onOpenTag)) {
    parser.on('opentag', onOpenTag);
  }

  if (!isUndefined(onCloseTag)) {
    parser.on('closetag', onCloseTag);
  }

  if (!isUndefined(onText)) {
    parser.on('text', onText);
  }

  const entryStream = entry.stream();
  let readByteLength = 0;

  try {
    for await (const chunk of entryStream) {
      readByteLength += chunk.length;

      // openOfficeDocumentOrThrow only checks the sizes the archive declares
      if (readByteLength > entry.uncompressedSize) {
        throw new FileTextExtractionError(
          `${entry.path} unpacks to more bytes than it declares`,
          'FILE_TOO_LARGE',
        );
      }

      parser.write(decoder.write(chunk));

      if (shouldStop()) {
        return;
      }
    }

    parser.write(decoder.end()).close();
  } finally {
    entryStream.destroy();
  }
};
