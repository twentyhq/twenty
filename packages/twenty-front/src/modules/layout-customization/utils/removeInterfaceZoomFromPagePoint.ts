type Point = { x: number; y: number };

export const removeInterfaceZoomFromPagePoint = (point: Point): Point => {
  const zoom = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;

  return { x: point.x / zoom, y: point.y / zoom };
};
