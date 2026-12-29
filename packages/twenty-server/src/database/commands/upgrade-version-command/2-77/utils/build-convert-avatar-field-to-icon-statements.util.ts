import { capitalize } from 'twenty-shared/utils';

import { LEGACY_AVATAR_TEXT_PROPERTY_NAMES } from 'src/database/commands/upgrade-version-command/2-77/constants/legacy-avatar-text-property-names.constant';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

export const buildConvertAvatarFieldToIconStatements = ({
  schemaName,
  tableName,
  fieldName,
}: {
  schemaName: string;
  tableName: string;
  fieldName: string;
}): string[] => {
  const table = `${escapeIdentifier(schemaName)}.${escapeIdentifier(tableName)}`;
  const iconColumn = escapeIdentifier(fieldName);
  const computeLegacyColumn = (propertyName: string) =>
    escapeIdentifier(`${fieldName}${capitalize(propertyName)}`);
  const filesColumn = computeLegacyColumn('files');
  const hasImage = `CASE WHEN jsonb_typeof(${filesColumn}) = 'array' THEN jsonb_array_length(${filesColumn}) > 0 ELSE false END`;
  const textProperties = LEGACY_AVATAR_TEXT_PROPERTY_NAMES.map(
    (propertyName) =>
      `'${propertyName}', NULLIF(${computeLegacyColumn(propertyName)}, '')`,
  );
  const legacyColumns = [
    ...LEGACY_AVATAR_TEXT_PROPERTY_NAMES.map(computeLegacyColumn),
    filesColumn,
  ];

  return [
    `ALTER TABLE ${table} ADD COLUMN ${iconColumn} jsonb`,
    `UPDATE ${table} SET ${iconColumn} = jsonb_build_object(${textProperties.join(', ')}, 'files', CASE WHEN ${hasImage} THEN ${filesColumn} ELSE NULL END) WHERE NULLIF(${computeLegacyColumn('iconName')}, '') IS NOT NULL OR NULLIF(${computeLegacyColumn('emoji')}, '') IS NOT NULL OR ${hasImage}`,
    `ALTER TABLE ${table} ${legacyColumns.map((legacyColumn) => `DROP COLUMN ${legacyColumn}`).join(', ')}`,
  ];
};
