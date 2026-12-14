import { globeFacingCameraDistance } from './globe-facing-camera-distance';
import { GLOBE_VIEW } from './globe-view';

const DEGREES = Math.PI / 180;

type ProjectOnGlobeCardArgs = {
  place: readonly [number, number];
  center: readonly [number, number];
  zoom: number;
  aspect: number;
};

export const projectOnGlobeCard = ({
  place,
  center,
  zoom,
  aspect,
}: ProjectOnGlobeCardArgs): { left: number; top: number } | null => {
  const [longitude, latitude] = place;
  const phi = latitude * DEGREES;
  const lambda = longitude * DEGREES;
  const x = GLOBE_VIEW.radius * Math.cos(phi) * Math.sin(lambda);
  const y = GLOBE_VIEW.radius * Math.sin(phi);
  const z = GLOBE_VIEW.radius * Math.cos(phi) * Math.cos(lambda);

  const spin = -center[0] * DEGREES;
  const spunX = x * Math.cos(spin) + z * Math.sin(spin);
  const spunZ = -x * Math.sin(spin) + z * Math.cos(spin);

  const tilt = center[1] * DEGREES;
  const tiltedY = y * Math.cos(tilt) - spunZ * Math.sin(tilt);
  const tiltedZ = y * Math.sin(tilt) + spunZ * Math.cos(tilt);

  const distance = globeFacingCameraDistance(zoom);
  if (tiltedZ <= (GLOBE_VIEW.radius * GLOBE_VIEW.radius) / distance) {
    return null;
  }

  const halfHeight = Math.tan((GLOBE_VIEW.fieldOfViewDegrees / 2) * DEGREES);
  const depth = distance - tiltedZ;
  const normalizedX = spunX / depth / (halfHeight * aspect);
  const normalizedY = tiltedY / depth / halfHeight;

  return { left: 50 + normalizedX * 50, top: 50 - normalizedY * 50 };
};
