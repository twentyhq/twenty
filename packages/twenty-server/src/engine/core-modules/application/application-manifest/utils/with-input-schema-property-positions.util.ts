import { isDefined } from 'twenty-shared/utils';
import {
  compareInputSchemaPropertyEntriesByPosition,
  type InputSchema,
  type InputSchemaProperty,
} from 'twenty-shared/workflow';

const withPropertyPositions = (
  property: InputSchemaProperty,
): InputSchemaProperty => ({
  ...property,
  ...(isDefined(property.items)
    ? { items: withPropertyPositions(property.items) }
    : {}),
  ...(isDefined(property.properties)
    ? {
        properties: Object.fromEntries(
          Object.entries(property.properties)
            // Positions already set, by the author or an export, win over key order
            .sort(compareInputSchemaPropertyEntriesByPosition)
            .map(([key, childProperty], position) => [
              key,
              { ...withPropertyPositions(childProperty), position },
            ]),
        ),
      }
    : {}),
});

export const withInputSchemaPropertyPositions = (
  inputSchema: InputSchema,
): InputSchema => inputSchema.map(withPropertyPositions);
