import { getUiZoom } from '@/ui/theme/utils/getUiZoom';

type Point = { x: number; y: number };

export const removeInterfaceZoomFromPagePoint = (point: Point): Point => {
  const zoom = getUiZoom();

  return { x: point.x / zoom, y: point.y / zoom };
};
