import { isNumber } from '@sniptt/guards';

const getPosition = (property: object): number =>
  'position' in property && isNumber(property.position)
    ? property.position
    : Number.MAX_SAFE_INTEGER;

export const compareInputSchemaPropertyEntriesByPosition = (
  [, firstProperty]: [string, object],
  [, secondProperty]: [string, object],
): number => getPosition(firstProperty) - getPosition(secondProperty);
