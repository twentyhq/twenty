import { isQueryTimeFormulaFieldMetadata } from 'twenty-shared/utils';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { formatFieldMetadataItemInput } from '@/object-metadata/utils/formatFieldMetadataItemInput';
import { type SettingsDataModelFieldEditFormValues } from '@/settings/data-model/types/SettingsDataModelFieldEditFormValues';

export const isFormulaSwitchedToComputedOnRead = ({
  fieldMetadataItem,
  formValues,
}: {
  fieldMetadataItem: FieldMetadataItem;
  formValues: SettingsDataModelFieldEditFormValues;
}): boolean =>
  !isQueryTimeFormulaFieldMetadata(fieldMetadataItem) &&
  isQueryTimeFormulaFieldMetadata(formatFieldMetadataItemInput(formValues));
