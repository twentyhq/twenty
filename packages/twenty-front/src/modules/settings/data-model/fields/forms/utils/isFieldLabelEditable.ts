import { type FieldMetadataType } from 'twenty-shared/types';

import { isCustomNonRelationField } from '@/settings/data-model/fields/forms/utils/isCustomNonRelationField';

export const isFieldLabelEditable = ({
  isCustomField,
  fieldType,
}: {
  isCustomField: boolean;
  fieldType: FieldMetadataType;
}) => !isCustomField || isCustomNonRelationField({ isCustomField, fieldType });
