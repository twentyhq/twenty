import { GLOBE_VIEW } from './globe-view';

const DEGREES = Math.PI / 180;

// The camera distance at which the globe stands `zoom` times its frame's
// height.
export const globeFacingCameraDistance = (zoom: number): number =>
  GLOBE_VIEW.radius /
  Math.sin(Math.atan(zoom * Math.tan((GLOBE_VIEW.fovDegrees / 2) * DEGREES)));
