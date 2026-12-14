import { FieldMetadataType } from 'twenty-shared/types';

export const isCustomNonRelationField = ({
  isCustomField,
  fieldType,
}: {
  isCustomField: boolean;
  fieldType?: FieldMetadataType;
}) =>
  isCustomField &&
  fieldType !== FieldMetadataType.RELATION &&
  fieldType !== FieldMetadataType.MORPH_RELATION;
