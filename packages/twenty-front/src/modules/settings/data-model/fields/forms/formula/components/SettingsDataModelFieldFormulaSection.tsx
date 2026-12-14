import { type FieldMetadataType } from 'twenty-shared/types';
import { isFormulaFieldMetadataType } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsDataModelFieldFormulaSectionContent } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaSectionContent';

type SettingsDataModelFieldFormulaSectionProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  fieldType: FieldMetadataType;
  existingFieldMetadataId?: string;
};

export const SettingsDataModelFieldFormulaSection = ({
  objectMetadataItem,
  fieldType,
  existingFieldMetadataId,
}: SettingsDataModelFieldFormulaSectionProps) => {
  if (!isFormulaFieldMetadataType(fieldType)) {
    return null;
  }

  return (
    <SettingsDataModelFieldFormulaSectionContent
      objectMetadataItem={objectMetadataItem}
      fieldType={fieldType}
      existingFieldMetadataId={existingFieldMetadataId}
    />
  );
};
