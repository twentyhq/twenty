import { type DatabaseCrudOperation } from 'twenty-shared/ai';
import { camelToSnakeCase } from 'twenty-shared/utils';

import { DATABASE_CRUD_TOOL_SPECS } from 'src/engine/core-modules/tool-provider/constants/database-crud-tool-specs.constant';

const buildToolNamePrefix = (operation: string): string => `${operation}_`;

export const isDatabaseCrudToolName = (toolName: string): boolean =>
  Object.keys(DATABASE_CRUD_TOOL_SPECS).some((operation) =>
    toolName.startsWith(buildToolNamePrefix(operation)),
  );

export const buildDatabaseCrudToolName = ({
  operation,
  nameSingular,
  namePlural,
}: {
  operation: DatabaseCrudOperation;
  nameSingular: string;
  namePlural: string;
}): string =>
  `${buildToolNamePrefix(operation)}${camelToSnakeCase(
    DATABASE_CRUD_TOOL_SPECS[operation].isPlural ? namePlural : nameSingular,
  )}`;
