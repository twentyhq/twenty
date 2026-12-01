import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import {
  type WorkspaceSchemaField,
  type WorkspaceSchemaObject,
} from 'src/engine/metadata-modules/ai/ai-chat/types/workspace-schema-object.type';

// Keeps a workspace with hundreds of custom objects from flooding the prompt: objects
// past the budget are listed by name, and get_field_metadata gives their fields
const WORKSPACE_SCHEMA_MAX_CHARACTERS = 16_000;

const HEADER = `## Workspace Schema
Objects you can query, with their fields: \`name TYPE\`, relations as \`name → object\` (\`object[]\` for one-to-many), select options as \`TYPE(VALUE|VALUE)\`. Every object also has id, createdAt and updatedAt. Use these exact field names and option values in filters and writes; call get_field_metadata only for objects listed by name alone.`;

const formatField = (field: WorkspaceSchemaField): string => {
  if (isDefined(field.relationTargetObjectName)) {
    return `${field.name} → ${field.relationTargetObjectName}${field.isToMany ? '[]' : ''}`;
  }

  if (isNonEmptyArray(field.optionValues)) {
    return `${field.name} ${field.type}(${field.optionValues.join('|')})`;
  }

  return `${field.name} ${field.type}`;
};

const formatObject = (object: WorkspaceSchemaObject): string => {
  const labelPart = isDefined(object.labelIdentifierFieldName)
    ? `, label field ${object.labelIdentifierFieldName}`
    : '';

  return `- ${object.nameSingular} (${object.labelPlural}${labelPart}): ${object.fields.map(formatField).join(', ')}`;
};

export const buildWorkspaceSchemaSection = (
  objects: WorkspaceSchemaObject[],
): string => {
  if (objects.length === 0) {
    return '';
  }

  const sortedObjects = [...objects].sort((objectA, objectB) =>
    objectA.nameSingular.localeCompare(objectB.nameSingular),
  );

  const lines = [HEADER];
  const objectNamesWithoutFields: string[] = [];
  let length = HEADER.length;

  for (const object of sortedObjects) {
    if (object.isSystem) {
      objectNamesWithoutFields.push(object.nameSingular);

      continue;
    }

    const line = formatObject(object);

    if (length + line.length > WORKSPACE_SCHEMA_MAX_CHARACTERS) {
      objectNamesWithoutFields.push(object.nameSingular);

      continue;
    }

    lines.push(line);
    length += line.length;
  }

  if (isNonEmptyArray(objectNamesWithoutFields)) {
    lines.push(`- Also queryable: ${objectNamesWithoutFields.join(', ')}`);
  }

  return lines.join('\n');
};
