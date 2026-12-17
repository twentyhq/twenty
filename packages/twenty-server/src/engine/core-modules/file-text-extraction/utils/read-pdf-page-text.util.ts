import { type PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';

export const readPdfPageText = async ({
  pdfDocument,
  pageNumber,
}: {
  pdfDocument: PDFDocumentProxy;
  pageNumber: number;
}): Promise<string> => {
  const page = await pdfDocument.getPage(pageNumber);

  try {
    const { items } = await page.getTextContent();

    return items
      .map((item) =>
        'str' in item ? `${item.str}${item.hasEOL ? '\n' : ''}` : '',
      )
      .join('')
      .trim();
  } finally {
    page.cleanup();
  }
};
