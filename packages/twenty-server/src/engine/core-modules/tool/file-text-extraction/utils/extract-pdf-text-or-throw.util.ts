import { setImmediate } from 'node:timers/promises';

export const extractPdfTextOrThrow = async (
  buffer: Buffer,
): Promise<string> => {
  const { getDocument, VerbosityLevel } =
    await import('pdfjs-dist/legacy/build/pdf.mjs');

  const document = await getDocument({
    data: new Uint8Array(buffer),
    isEvalSupported: false,
    useSystemFonts: false,
    verbosity: VerbosityLevel.ERRORS,
  }).promise;

  try {
    const pageTexts: string[] = [];

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      const page = await document.getPage(pageNumber);
      const { items } = await page.getTextContent();

      pageTexts.push(
        items
          .map((item) =>
            'str' in item ? `${item.str}${item.hasEOL ? '\n' : ''}` : '',
          )
          .join(''),
      );

      page.cleanup();

      // pdfjs has no worker in Node, so a long PDF would block every other request
      await setImmediate();
    }

    return pageTexts.join('\n\n').trim();
  } finally {
    await document.destroy();
  }
};
