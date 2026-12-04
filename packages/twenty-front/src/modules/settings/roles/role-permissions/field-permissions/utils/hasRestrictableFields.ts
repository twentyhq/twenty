import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { getUserFacingFieldMetadataItemsSortedByLabel } from '@/settings/roles/role-permissions/field-permissions/utils/getUserFacingFieldMetadataItemsSortedByLabel';

export const hasRestrictableFields = ({
  objectMetadataItem,
  mode,
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'fields' | 'labelIdentifierFieldMetadataId'
  >;
  mode: SettingsRoleFieldsSelectMode;
}) =>
  getUserFacingFieldMetadataItemsSortedByLabel(objectMetadataItem).some(
    (field) =>
      mode === 'update'
        ? (field.isUIEditable ?? true)
        : field.id !== objectMetadataItem.labelIdentifierFieldMetadataId,
  );
