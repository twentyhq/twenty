import { GLOBE_VIEW } from './globe-view';

const DEGREES = Math.PI / 180;

export const globeFacingCameraDistance = (zoom: number): number =>
  GLOBE_VIEW.radius /
  Math.sin(
    Math.atan(zoom * Math.tan((GLOBE_VIEW.fieldOfViewDegrees / 2) * DEGREES)),
  );
