const PDFJS_ERRORS_ONLY_VERBOSITY = 0;

export const extractPdfText = async (fileBytes: Buffer): Promise<string> => {
  const { extractText, getDocumentProxy } = await import('unpdf');

  const pdfDocument = await getDocumentProxy(fileBytes, {
    verbosity: PDFJS_ERRORS_ONLY_VERBOSITY,
  });

  try {
    const { totalPages, text: pageTexts } = await extractText(pdfDocument, {
      mergePages: false,
    });

    if (pageTexts.every((pageText) => pageText.trim() === '')) {
      return '';
    }

    return pageTexts
      .map(
        (pageText, pageIndex) =>
          `[Page ${pageIndex + 1} of ${totalPages}]\n${pageText.trim()}`,
      )
      .join('\n\n');
  } finally {
    await pdfDocument.loadingTask.destroy();
  }
};
