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

const buildLeaf = (
  label: string,
  type: LeafType,
  value: string | null = null,
): Leaf => ({
  isLeaf: true,
  type,
  label,
  value,
});

export const buildAppEventTriggerOutputSchema = ({
  name,
  schema,
}: {
  name: string;
  schema: Pick<InputJsonSchema, 'properties'>;
}): BaseOutputSchemaV2 => ({
  id: buildLeaf('Id', 'string'),
  type: buildLeaf('Event', 'string', name),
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
