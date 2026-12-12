import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { ALWAYS_VISIBLE_FIELDS } from '@/settings/roles/role-permissions/field-permissions/constants/AlwaysVisibleFields';

export const isAlwaysVisibleField = (
  field: Pick<FieldMetadataItem, 'name' | 'isSystem' | 'universalIdentifier'>,
) =>
  (field.isSystem === true &&
    ALWAYS_VISIBLE_FIELDS.systemFieldNames.some(
      (systemFieldName) => systemFieldName === field.name,
    )) ||
  ALWAYS_VISIBLE_FIELDS.standardFieldUniversalIdentifiers.some(
    (universalIdentifier) => universalIdentifier === field.universalIdentifier,
  );
