const getRenderedBoxes = (element: Element): DOMRect[] =>
  getComputedStyle(element).display === 'contents'
    ? Array.from(element.children).flatMap(getRenderedBoxes)
    : [element.getBoundingClientRect()];

export const getNavigationMenuSectionRenderedHeight = (
  containerElement: HTMLElement,
) => {
  const boxes = getRenderedBoxes(containerElement);

  if (boxes.length === 0) {
    return 0;
  }

  return (
    Math.max(...boxes.map((box) => box.bottom)) -
    Math.min(...boxes.map((box) => box.top))
  );
};
