import { FORBIDDEN_PROPERTY_NAMES } from '@/constants/ForbiddenPropertyNames';
import { CustomError } from '@/utils/errors/CustomError';
import { isDefined } from '@/utils/validation/isDefined';

// An event payload carries only the properties it was given, so a missing one reads as null
export const readExpressionVariablePathOrThrow = ({
  value,
  segments,
}: {
  value: unknown;
  segments: string[];
}): unknown => {
  let currentValue = value;

  for (const segment of segments) {
    if (FORBIDDEN_PROPERTY_NAMES.has(segment)) {
      throw new CustomError(
        `Cannot read "${segment}"`,
        'FORBIDDEN_PATH_SEGMENT',
      );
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
