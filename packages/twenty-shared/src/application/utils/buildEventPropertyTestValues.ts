import { isNonEmptyArray } from '@/utils/array/isNonEmptyArray';
import { type InputJsonSchema } from '@/logic-function/input-json-schema.type';
import { isDefined } from '@/utils/validation/isDefined';

const TEST_UUID = '20202020-0000-4000-8000-000000000000';
const TEST_TEXT = 'Sample text';
const TEST_NUMBER = 20;

const buildTestNumber = ({
  minimum,
  maximum,
  isInteger,
}: {
  minimum?: number;
  maximum?: number;
  isInteger: boolean;
}): number => {
  const lowest = isDefined(minimum) ? minimum : -Infinity;
  const highest = isDefined(maximum) ? maximum : Infinity;
  const clamped = Math.min(Math.max(TEST_NUMBER, lowest), highest);

  if (!isInteger || Number.isInteger(clamped)) {
    return clamped;
  }

  const roundedUp = Math.ceil(clamped);

  return roundedUp <= highest ? roundedUp : Math.floor(clamped);
};

const buildTestValue = (propertySchema: InputJsonSchema): unknown => {
  if (isNonEmptyArray(propertySchema.enum)) {
    return propertySchema.enum[0];
  }

  switch (propertySchema.type) {
    case 'string':
      if (propertySchema.format === 'uuid') {
        return TEST_UUID;
      }

      return propertySchema.format === 'date-time'
        ? new Date().toISOString()
        : TEST_TEXT;
    case 'record':
      return TEST_UUID;
    case 'number':
    case 'integer':
      return buildTestNumber({
        minimum: propertySchema.minimum,
        maximum: propertySchema.maximum,
        isInteger: propertySchema.type === 'integer',
      });
    case 'boolean':
      return true;
    case 'array':
    case 'records':
      return [];
    case 'object':
      return buildEventPropertyTestValues(propertySchema);
    default:
      return null;
  }
};

// Values a real emission of the event would be allowed to carry
export const buildEventPropertyTestValues = (
  schema: Pick<InputJsonSchema, 'properties'>,
): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(schema.properties ?? {}).map(
      ([propertyName, propertySchema]) => [
        propertyName,
        buildTestValue(propertySchema),
      ],
    ),
  );
