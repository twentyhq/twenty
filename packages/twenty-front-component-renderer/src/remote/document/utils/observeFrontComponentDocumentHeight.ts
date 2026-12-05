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
  scheduleMeasurement();

  return () => resizeObserver.disconnect();
};
