// The document fills its frame, so its intrinsic height is read with the root at max-content, as ext-apps does
const measureDocumentHeight = (): number => {
  const rootElement = document.documentElement;
  const previousHeight = rootElement.style.height;

  rootElement.style.height = 'max-content';

  const height = Math.ceil(rootElement.getBoundingClientRect().height);

  rootElement.style.height = previousHeight;

  return height;
};

export const observeFrontComponentDocumentHeight = (
  onHeightChange: (height: number) => void,
): void => {
  let lastHeight: number | null = null;
  let isMeasurementScheduled = false;

  const scheduleMeasurement = () => {
    if (isMeasurementScheduled) {
      return;
    }

    isMeasurementScheduled = true;

    requestAnimationFrame(() => {
      isMeasurementScheduled = false;

      const height = measureDocumentHeight();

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
};
