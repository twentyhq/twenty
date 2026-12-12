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

const buildLeaf = ({
  label,
  type,
  value = null,
}: {
  label: string;
  type: LeafType;
  value?: string | null;
}): Leaf => ({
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
  id: buildLeaf({ label: 'Id', type: 'string' }),
  type: buildLeaf({ label: 'Event', type: 'string', value: name }),
  occurredAt: buildLeaf({ label: 'Occurred at', type: 'string' }),
  properties: {
    isLeaf: false,
    type: 'object',
    label: 'Properties',
    value: Object.fromEntries(
      Object.entries(schema.properties ?? {}).map(
        ([propertyName, propertySchema]) => [
          propertyName,
          buildLeaf({
            label: propertySchema.label ?? propertyName,
            type: toLeafType(propertySchema.type),
          }),
        ],
      ),
    ),
  },
});
