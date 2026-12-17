import { isNonEmptyString } from '@sniptt/guards';
import { getDocument, VerbosityLevel } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { WorkerMessageHandler } from 'pdfjs-dist/legacy/build/pdf.worker.mjs';

import { FileTextExtractionError } from 'src/engine/core-modules/file-text-extraction/errors/file-text-extraction.error';
import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';
import { FileTextPartWriter } from 'src/engine/core-modules/file-text-extraction/utils/file-text-part-writer';
import { readPdfPageText } from 'src/engine/core-modules/file-text-extraction/utils/read-pdf-page-text.util';

export const extractPdfTextPartOrThrow = async ({
  content,
  offset,
}: {
  content: Buffer;
  offset: number;
}): Promise<FileTextPart> => {
  // pdfjs runs its worker in this thread when it finds it here, so the bundle needs no worker file
  Object.assign(globalThis, { pdfjsWorker: { WorkerMessageHandler } });

  const pdfDocument = await getDocument({
    data: new Uint8Array(content),
    isEvalSupported: false,
    useSystemFonts: false,
    verbosity: VerbosityLevel.ERRORS,
  }).promise;

  try {
    const pageCount = pdfDocument.numPages;

    if (offset > 0 && offset >= pageCount) {
      throw new FileTextExtractionError(
        `Offset ${offset} is past the end of the PDF, which has ${pageCount} pages`,
        'OFFSET_OUT_OF_RANGE',
      );
    }

    const partWriter = new FileTextPartWriter('\n\n');

    for (let pageIndex = offset; pageIndex < pageCount; pageIndex++) {
      const pageNumber = pageIndex + 1;
      const pageText = await readPdfPageText({ pdfDocument, pageNumber });

      if (!isNonEmptyString(pageText)) {
        continue;
      }

      const pageBlock = `[Page ${pageNumber} of ${pageCount}]\n${pageText}`;

      if (partWriter.tryAppend(pageBlock)) {
        continue;
      }

      if (!partWriter.isEmpty()) {
        return { text: partWriter.getText(), nextOffset: pageIndex };
      }

      partWriter.appendTruncated({
        block: pageBlock,
        truncationNote: `\n[The rest of page ${pageNumber} is too long to read]`,
      });

      return pageNumber < pageCount
        ? { text: partWriter.getText(), nextOffset: pageNumber }
        : { text: partWriter.getText() };
    }

    if (partWriter.isEmpty() && offset === 0) {
      throw new FileTextExtractionError(
        'The PDF holds no text, it may only hold scanned pages or images',
        'FILE_HAS_NO_TEXT',
      );
    }

    return { text: partWriter.getText() };
  } finally {
    await pdfDocument.destroy();
  }
};
