import { doNotTranslate } from 'twenty-shared/i18n';

const PINWHEEL_SIZE = 14;
const RING_WIDTH = 1;
const BLADE_TWIST_DEGREES = 42;
const BLADE_CURVE_REACH = 0.62;

const getPointOnCircle = ({
  angleInDegrees,
  radius,
}: {
  angleInDegrees: number;
  radius: number;
}) => {
  const angleInRadians = (angleInDegrees * Math.PI) / 180;
  const center = PINWHEEL_SIZE / 2;
  const round = (value: number) => Math.round(value * 100) / 100;

  return [
    round(center + radius * Math.cos(angleInRadians)),
    round(center + radius * Math.sin(angleInRadians)),
  ].join(' ');
};

export const getPinwheelSegments = ({ count }: { count: number }) => {
  const center = PINWHEEL_SIZE / 2;
  const radius = PINWHEEL_SIZE / 2;
  const ringRadius = radius - RING_WIDTH / 2;
  const curveRadius = radius * BLADE_CURVE_REACH;

  return Array.from({ length: count }, (_, index) => {
    const startAngle = -90 + (index * 360) / count;
    const endAngle = -90 + ((index + 1) * 360) / count;
    const bladeStart = getPointOnCircle({ angleInDegrees: startAngle, radius });
    const bladeEnd = getPointOnCircle({ angleInDegrees: endAngle, radius });
    const startCurve = getPointOnCircle({
      angleInDegrees: startAngle - BLADE_TWIST_DEGREES,
      radius: curveRadius,
    });
    const endCurve = getPointOnCircle({
      angleInDegrees: endAngle - BLADE_TWIST_DEGREES,
      radius: curveRadius,
    });
    const ringStart = getPointOnCircle({
      angleInDegrees: startAngle,
      radius: ringRadius,
    });
    const ringEnd = getPointOnCircle({
      angleInDegrees: endAngle,
      radius: ringRadius,
    });

    return {
      bladePath: doNotTranslate(
        `M${center} ${center}Q${startCurve} ${bladeStart}A${radius} ${radius} 0 0 1 ${bladeEnd}Q${endCurve} ${center} ${center}Z`,
      ),
      ringPath: doNotTranslate(
        `M${ringStart}A${ringRadius} ${ringRadius} 0 0 1 ${ringEnd}`,
      ),
    };
  });
};
