// The document fills its frame, so its intrinsic height is read with the root at max-content, as ext-apps does
export const measureFrontComponentDocumentHeight = (): number => {
  const rootElement = document.documentElement;
  const previousHeight = rootElement.style.height;

  rootElement.style.height = 'max-content';

  const height = Math.ceil(rootElement.getBoundingClientRect().height);

  rootElement.style.height = previousHeight;

  return height;
};
