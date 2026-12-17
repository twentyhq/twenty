import { isNonEmptyString, isUndefined } from '@sniptt/guards';

import { FileTextExtractionError } from 'src/engine/core-modules/file-text-extraction/errors/file-text-extraction.error';
import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';
import { FileTextPartWriter } from 'src/engine/core-modules/file-text-extraction/utils/file-text-part-writer';
import { getXmlLocalName } from 'src/engine/core-modules/file-text-extraction/utils/get-xml-local-name.util';
import { openOfficeDocumentOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/open-office-document-or-throw.util';
import { parseOfficeDocumentEntryOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/parse-office-document-entry-or-throw.util';

export const extractDocxTextPartOrThrow = async ({
  content,
  offset,
}: {
  content: Buffer;
  offset: number;
}): Promise<FileTextPart> => {
  const entries = await openOfficeDocumentOrThrow(content);
  const documentEntry = entries.get('word/document.xml');

  if (isUndefined(documentEntry)) {
    throw new FileTextExtractionError(
      'The document has no word/document.xml',
      'FILE_CONTENT_UNREADABLE',
    );
  }

  const partWriter = new FileTextPartWriter('\n');
  let paragraphIndex = 0;
  let paragraphText = '';
  let isInRun = false;
  let isInText = false;
  let nextOffset: number | undefined;

  const writeParagraph = () => {
    if (paragraphIndex < offset || !isNonEmptyString(paragraphText.trim())) {
      return;
    }

    if (partWriter.tryAppend(paragraphText)) {
      return;
    }

    if (!partWriter.isEmpty()) {
      nextOffset = paragraphIndex;

      return;
    }

    partWriter.appendTruncated({
      block: paragraphText,
      truncationNote: `\n[The rest of paragraph ${paragraphIndex + 1} is too long to read]`,
    });
    nextOffset = paragraphIndex + 1;
  };

  await parseOfficeDocumentEntryOrThrow({
    entry: documentEntry,
    shouldStop: () => !isUndefined(nextOffset),
    onOpenTag: ({ name }) => {
      switch (getXmlLocalName(name)) {
        case 'r':
          isInRun = true;
          break;
        case 't':
          isInText = isInRun;
          break;
        case 'tab':
          paragraphText += isInRun ? '\t' : '';
          break;
        case 'br':
        case 'cr':
          paragraphText += isInRun ? '\n' : '';
          break;
      }
    },
    onCloseTag: ({ name }) => {
      switch (getXmlLocalName(name)) {
        case 'r':
          isInRun = false;
          break;
        case 't':
          isInText = false;
          break;
        case 'p':
          if (isUndefined(nextOffset)) {
            writeParagraph();
            paragraphIndex++;
          }
          paragraphText = '';
          break;
      }
    },
    onText: (text) => {
      if (isInText) {
        paragraphText += text;
      }
    },
  });

  if (!isUndefined(nextOffset)) {
    return { text: partWriter.getText(), nextOffset };
  }

  if (offset > 0 && offset >= paragraphIndex) {
    throw new FileTextExtractionError(
      `Offset ${offset} is past the end of the document, which has ${paragraphIndex} paragraphs`,
      'OFFSET_OUT_OF_RANGE',
    );
  }

  if (partWriter.isEmpty() && offset === 0) {
    throw new FileTextExtractionError(
      'The document holds no text',
      'FILE_HAS_NO_TEXT',
    );
  }

  return { text: partWriter.getText() };
};
