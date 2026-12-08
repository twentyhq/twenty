export const filterFieldsForRecordTableViewCreation = ({
  field,
  labelIdentifierFieldMetadataId,
}: {
  field: { id: string; isActive?: boolean | null; isSystem?: boolean | null };
  labelIdentifierFieldMetadataId: string | null;
}) =>
  field.isActive &&
  (field.id === labelIdentifierFieldMetadataId || !field.isSystem);
