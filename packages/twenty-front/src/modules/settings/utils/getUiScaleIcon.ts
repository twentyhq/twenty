import {
  type IconComponent,
  IconZoomIn,
  IconZoomOut,
  IconZoomReset,
} from 'twenty-ui/icon';

export const getUiScaleIcon = (percentage: number): IconComponent => {
  if (percentage < 100) {
    return IconZoomOut;
  }

  if (percentage > 100) {
    return IconZoomIn;
  }

  return IconZoomReset;
};
