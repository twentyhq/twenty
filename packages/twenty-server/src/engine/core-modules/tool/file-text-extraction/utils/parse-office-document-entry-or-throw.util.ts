import { SaxesParser, type SaxesTagPlain } from 'saxes';
import { StringDecoder } from 'string_decoder';
import { isDefined } from 'twenty-shared/utils';
import { type File as ZipEntry } from 'unzipper';

import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/tool/file-text-extraction/exceptions/file-text-extraction.exception';

type ParseOfficeDocumentEntryArgs = {
  entry: ZipEntry;
  onOpenTag?: (tag: SaxesTagPlain) => void;
  onCloseTag?: (tag: SaxesTagPlain) => void;
  onText?: (text: string) => void;
};

export const parseOfficeDocumentEntryOrThrow = async ({
  entry,
  onOpenTag,
  onCloseTag,
  onText,
}: ParseOfficeDocumentEntryArgs): Promise<void> => {
  const parser = new SaxesParser();
  const decoder = new StringDecoder('utf8');

  if (isDefined(onOpenTag)) {
    parser.on('opentag', onOpenTag);
  }

  if (isDefined(onCloseTag)) {
    parser.on('closetag', onCloseTag);
  }

  if (isDefined(onText)) {
    parser.on('text', onText);
  }

  let readBytes = 0;

  for await (const chunk of entry.stream()) {
    readBytes += chunk.length;

    // openOfficeDocumentOrThrow only checks the sizes the archive declares
    if (readBytes > entry.uncompressedSize) {
      throw new FileTextExtractionException({
        message: `${entry.path} unpacks to more bytes than it declares`,
        code: FileTextExtractionExceptionCode.FILE_CONTENT_UNREADABLE,
      });
    }

    parser.write(decoder.write(chunk));
  }

  parser.write(decoder.end()).close();
};
