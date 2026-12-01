type GetLayoutCustomizationBarSnappedOffsetArgs = {
  offset: { x: number; y: number };
  barSize: { width: number; height: number };
  viewportSize: { width: number; height: number };
  gutter: number;
  snapDistance: number;
};

export const getLayoutCustomizationBarSnappedOffset = ({
  offset,
  barSize,
  viewportSize,
  gutter,
  snapDistance,
}: GetLayoutCustomizationBarSnappedOffsetArgs) => {
  const homeLeft = (viewportSize.width - barSize.width) / 2;

  const left = homeLeft + offset.x;
  const top = gutter + offset.y;

  const distanceToLeft = left - gutter;
  const distanceToRight = viewportSize.width - gutter - (left + barSize.width);
  const distanceToTop = top - gutter;
  const distanceToBottom =
    viewportSize.height - gutter - (top + barSize.height);

  let snappedX = offset.x;
  let snappedY = offset.y;

  if (distanceToLeft < snapDistance && distanceToLeft <= distanceToRight) {
    snappedX = gutter - homeLeft;
  } else if (distanceToRight < snapDistance) {
    snappedX = viewportSize.width - gutter - barSize.width - homeLeft;
  }

  if (distanceToTop < snapDistance && distanceToTop <= distanceToBottom) {
    snappedY = 0;
  } else if (distanceToBottom < snapDistance) {
    snappedY = viewportSize.height - gutter * 2 - barSize.height;
  }

  return { x: snappedX, y: snappedY };
};
