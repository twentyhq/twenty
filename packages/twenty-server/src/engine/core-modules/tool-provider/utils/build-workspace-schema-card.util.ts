import { isNonEmptyString } from '@sniptt/guards';
import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { computeMorphOrRelationFieldJoinColumnName } from 'src/engine/metadata-modules/field-metadata/utils/compute-morph-or-relation-field-join-column-name.util';
import { sanitizePromptContextLine } from 'src/utils/sanitize-prompt-context-line.util';
import { type WorkspaceSchemaField } from 'src/engine/core-modules/tool-provider/types/workspace-schema-field.type';
import { type WorkspaceSchemaObject } from 'src/engine/core-modules/tool-provider/types/workspace-schema-object.type';

// Objects past this budget are listed by name only, so hundreds of custom objects cannot flood the prompt
const WORKSPACE_SCHEMA_MAX_CHARACTERS = 16_000;
const SCHEMA_TEXT_MAX_LENGTH = 100;

const HEADER = `## Workspace Schema
Objects you can query, with their fields: \`name TYPE\`, relations as \`name → object\` (\`object[]\` for one-to-many), select options as \`TYPE(VALUE|VALUE)\`. Every object also has id, createdAt and updatedAt. Use these exact field names and option values in filters and writes, except relations: write a many-to-one relation through its \`<name>Id\` column (e.g. companyId), filter it by that column or by a field of the related record one relation deep, and never write a one-to-many relation. Call list_fields only for objects listed by name alone.`;

const formatField = (field: WorkspaceSchemaField): string => {
  if (isDefined(field.relationTargetObjectName)) {
    return `${field.name} → ${field.relationTargetObjectName}${field.isToMany ? '[]' : ''}`;
  }

  const optionValues = (field.optionValues ?? [])
    .map((value) =>
      sanitizePromptContextLine({ value, maxLength: SCHEMA_TEXT_MAX_LENGTH }),
    )
    .filter(isNonEmptyString);

  if (isNonEmptyArray(optionValues)) {
    return `${field.name} ${field.type}(${optionValues.join('|')})`;
  }

  return `${field.name} ${field.type}`;
};

const formatObject = (object: WorkspaceSchemaObject): string => {
  const labelPart = isDefined(object.labelIdentifierFieldName)
    ? `, label field ${object.labelIdentifierFieldName}`
    : '';

  // labels and option values are workspace-entered: a line break would forge prompt lines
  const label =
    sanitizePromptContextLine({
      value: object.labelPlural,
      maxLength: SCHEMA_TEXT_MAX_LENGTH,
    }) ?? object.nameSingular;

  return `- ${object.nameSingular} (${label}${labelPart}): ${object.fields.map(formatField).join(', ')}`;
};

export const buildWorkspaceSchemaCard = (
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

  let hasLinks = false;

  // Keep the regular schema intact even in workspaces with many custom link targets.
  for (const object of sortedObjects) {
    if (!object.isSystem) {
      continue;
    }

    if (
      !object.fields.some(
        (field) => field.type === FieldMetadataType.RELATION,
      ) ||
      !object.fields.some(
        (field) => field.type === FieldMetadataType.MORPH_RELATION,
      )
    ) {
      continue;
    }

    const columns = object.fields.map(
      (field) =>
        `${computeMorphOrRelationFieldJoinColumnName(field)} → ${field.relationTargetObjectName}`,
    );
    const line = `\n${hasLinks ? '' : 'Query link records separately. Filter by one ID and select the other.\n'}- ${object.nameSingular}: ${columns.join(', ')}`;

    if (section.length + line.length <= WORKSPACE_SCHEMA_MAX_CHARACTERS) {
      section += line;
      hasLinks = true;
    }
  }

  return section;
};
