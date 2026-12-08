import { isDefined } from 'twenty-shared/utils';

export const renderPdfFirstPageToDataUrl = async ({
  data,
  widthInPixels,
}: {
  data: ArrayBuffer;
  widthInPixels: number;
}) => {
  const [{ getDocument, GlobalWorkerOptions }, { default: workerUrl }] =
    await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);

  GlobalWorkerOptions.workerSrc = workerUrl;

  const pdfDocument = await getDocument({ data }).promise;

  try {
    const firstPage = await pdfDocument.getPage(1);
    const unscaledViewport = firstPage.getViewport({ scale: 1 });
    const viewport = firstPage.getViewport({
      scale: widthInPixels / unscaledViewport.width,
    });
    const canvas = document.createElement('canvas');
    const canvasContext = canvas.getContext('2d');

    if (!isDefined(canvasContext)) {
      return undefined;
    }

    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);

    await firstPage.render({ canvasContext, viewport }).promise;

    return canvas.toDataURL('image/png');
  } finally {
    await pdfDocument.destroy();
  }
};
