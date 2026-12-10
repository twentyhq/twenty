import { type InputSchema, type InputSchemaProperty } from '@/workflow';
import { isDefined } from '@/utils';

// Input schemas are stored as jsonb, which reorders object keys, so declaration order is kept as a position
const addPropertyPositions = (
  property: InputSchemaProperty,
): InputSchemaProperty => ({
  ...property,
  ...(isDefined(property.items)
    ? { items: addPropertyPositions(property.items) }
    : {}),
  ...(isDefined(property.properties)
    ? {
        properties: Object.fromEntries(
          Object.entries(property.properties).map(([key, value], index) => [
            key,
            {
              ...addPropertyPositions(value),
              position: value.position ?? index,
            },
          ]),
        ),
      }
    : {}),
});

export const addInputSchemaPropertyPositions = (
  inputSchema: InputSchema,
): InputSchema => inputSchema.map(addPropertyPositions);
