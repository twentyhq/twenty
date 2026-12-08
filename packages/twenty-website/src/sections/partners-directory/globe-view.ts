const DEGREES = Math.PI / 180;

const TILT_DEGREES = 8;
const FRONT_LONGITUDE = -5;

export const GLOBE_VIEW = {
  previewDistance: 4.3,
  pose: {
    rotationX: TILT_DEGREES * DEGREES,
    rotationY: -FRONT_LONGITUDE * DEGREES,
  },
  radius: 2,
  fieldOfViewDegrees: 30,
  facingZoom: 2.5,
} as const;
