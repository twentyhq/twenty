import { FeatureFlagKey, type FieldMetadataType } from 'twenty-shared/types';
import { isFormulaFieldMetadataType } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsDataModelFieldFormulaSectionContent } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaSectionContent';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';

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
  const isFormulaFieldEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_FORMULA_FIELD_ENABLED,
  );

  if (!isFormulaFieldEnabled || !isFormulaFieldMetadataType(fieldType)) {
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
