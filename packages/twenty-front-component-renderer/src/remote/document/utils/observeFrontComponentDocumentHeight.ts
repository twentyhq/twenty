import { measureFrontComponentDocumentHeight } from '@/remote/document/utils/measureFrontComponentDocumentHeight';

export const observeFrontComponentDocumentHeight = (
  onHeightChange: (height: number) => void,
): (() => void) => {
  let lastHeight: number | null = null;
  let isMeasurementScheduled = false;

  const scheduleMeasurement = () => {
    if (isMeasurementScheduled) {
      return;
    }

    isMeasurementScheduled = true;

    requestAnimationFrame(() => {
      isMeasurementScheduled = false;

      const height = measureFrontComponentDocumentHeight();

      if (height !== lastHeight) {
        lastHeight = height;
        onHeightChange(height);
      }
    });
  };

  const resizeObserver = new ResizeObserver(scheduleMeasurement);

  resizeObserver.observe(document.documentElement);
  resizeObserver.observe(document.body);

  // html and body fill the frame, so content growing inside them resizes neither
  const mutationObserver = new MutationObserver(scheduleMeasurement);

  mutationObserver.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    characterData: true,
  });

  // Images and fonts change the layout without a DOM mutation
  document.addEventListener('load', scheduleMeasurement, true);
  document.fonts.addEventListener('loadingdone', scheduleMeasurement);

  scheduleMeasurement();

  return () => {
    resizeObserver.disconnect();
    mutationObserver.disconnect();
    document.removeEventListener('load', scheduleMeasurement, true);
    document.fonts.removeEventListener('loadingdone', scheduleMeasurement);
  };
};
