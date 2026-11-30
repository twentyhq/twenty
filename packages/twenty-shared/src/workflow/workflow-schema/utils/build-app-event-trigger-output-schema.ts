import { type InputJsonSchema } from '@/logic-function/input-json-schema.type';
import {
  type BaseOutputSchemaV2,
  type Leaf,
  type LeafType,
} from '@/workflow/workflow-schema/types/BaseOutputSchema';

const toLeafType = (type: InputJsonSchema['type']): LeafType => {
  switch (type) {
    case 'string':
    case 'record':
      return 'string';
    case 'number':
    case 'integer':
      return 'number';
    case 'boolean':
      return 'boolean';
    default:
      return 'unknown';
  }
};

const buildLeaf = (label: string, type: LeafType): Leaf => ({
  isLeaf: true,
  type,
  label,
  value: null,
});

// Mirrors the occurrence an app event run receives, so steps read {{trigger.properties.x}}
export const buildAppEventTriggerOutputSchema = (
  schema: Pick<InputJsonSchema, 'properties'>,
): BaseOutputSchemaV2 => ({
  id: buildLeaf('Id', 'string'),
  type: buildLeaf('Event', 'string'),
  occurredAt: buildLeaf('Occurred at', 'string'),
  properties: {
    isLeaf: false,
    type: 'object',
    label: 'Properties',
    value: Object.fromEntries(
      Object.entries(schema.properties ?? {}).map(
        ([propertyName, propertySchema]) => [
          propertyName,
          buildLeaf(
            propertySchema.label ?? propertyName,
            toLeafType(propertySchema.type),
          ),
        ],
      ),
    ),
  },
});
