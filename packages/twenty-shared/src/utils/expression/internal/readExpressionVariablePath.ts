import { FORBIDDEN_PROPERTY_NAMES } from '@/constants/ForbiddenPropertyNames';
import { isDefined } from '@/utils/validation/isDefined';

// A path with no value reads as null rather than failing, as an event payload carries only the properties it was given
export const readExpressionVariablePath = ({
  value,
  segments,
}: {
  value: unknown;
  segments: string[];
}): unknown => {
  let currentValue = value;

  for (const segment of segments) {
    if (FORBIDDEN_PROPERTY_NAMES.has(segment)) {
      throw new Error(`Cannot read "${segment}"`);
    }

    if (!isDefined(currentValue)) {
      return null;
    }

    const container: object = Object(currentValue);

    currentValue = Object.prototype.hasOwnProperty.call(container, segment)
      ? Reflect.get(container, segment)
      : null;
  }

  if (!isDefined(currentValue)) {
    return null;
  }

  return currentValue instanceof Date
    ? currentValue.toISOString()
    : currentValue;
};
