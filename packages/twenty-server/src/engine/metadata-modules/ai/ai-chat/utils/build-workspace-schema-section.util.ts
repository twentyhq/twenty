import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type WorkspaceSchemaField } from 'src/engine/metadata-modules/ai/ai-chat/types/workspace-schema-field.type';
import { type WorkspaceSchemaObject } from 'src/engine/metadata-modules/ai/ai-chat/types/workspace-schema-object.type';

// Objects past this budget are listed by name only, so hundreds of custom objects cannot flood the prompt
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
    objectA.nameSingular.localeCompare(objectB.nameSingular, 'en'),
  );

  const linesWithFields: { objectName: string; line: string }[] = [];
  const objectNamesWithoutFields: string[] = [];
  let length = HEADER.length;

  for (const object of sortedObjects) {
    if (object.isSystem) {
      objectNamesWithoutFields.push(object.nameSingular);

      continue;
    }

    const line = formatObject(object);

    if (length + 1 + line.length > WORKSPACE_SCHEMA_MAX_CHARACTERS) {
      objectNamesWithoutFields.push(object.nameSingular);

      continue;
    }

    linesWithFields.push({ objectName: object.nameSingular, line });
    length += 1 + line.length;
  }

  const render = () =>
    [
      HEADER,
      ...linesWithFields.map(({ line }) => line),
      ...(isNonEmptyArray(objectNamesWithoutFields)
        ? [`- Also queryable: ${objectNamesWithoutFields.join(', ')}`]
        : []),
    ].join('\n');

  let section = render();

  // the names-only line must fit too, so objects give up their fields from the end
  while (section.length > WORKSPACE_SCHEMA_MAX_CHARACTERS) {
    const removed = linesWithFields.pop();

    if (!isDefined(removed)) {
      break;
    }

    objectNamesWithoutFields.push(removed.objectName);
    objectNamesWithoutFields.sort((nameA, nameB) =>
      nameA.localeCompare(nameB, 'en'),
    );
    section = render();
  }

  return section;
};
