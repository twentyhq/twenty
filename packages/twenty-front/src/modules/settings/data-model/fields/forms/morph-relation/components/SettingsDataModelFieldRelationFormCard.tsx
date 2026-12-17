import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';
import { themeCssVariables } from 'twenty-ui/theme';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import {
  SettingsDataModelFieldRelationForm,
  type SettingsDataModelFieldMorphRelationFormValues,
} from '@/settings/data-model/fields/forms/morph-relation/components/SettingsDataModelFieldRelationForm';
import { SettingsDataModelFieldRelationJunctionForm } from '@/settings/data-model/fields/forms/morph-relation/components/SettingsDataModelFieldRelationJunctionForm';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type SettingsDataModelFieldEditFormValues } from '@/settings/data-model/types/SettingsDataModelFieldEditFormValues';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

type SettingsDataModelFieldRelationFormCardProps = {
  existingFieldMetadataId: string;
  objectNameSingular: string;
  disabled?: boolean;
  sourceFieldNameInput: ReactNode;
};

export const SettingsDataModelFieldRelationFormCard = ({
  existingFieldMetadataId,
  objectNameSingular,
  disabled = false,
  sourceFieldNameInput,
}: SettingsDataModelFieldRelationFormCardProps) => {
  const { watch } = useFormContext<
    SettingsDataModelFieldMorphRelationFormValues &
      SettingsDataModelFieldEditFormValues
  >();

  const { objectMetadataItems } = useObjectMetadataItems();

  const sourceObjectMetadataItem = objectMetadataItems.find(
    (item) => item.nameSingular === objectNameSingular,
  );

  if (!sourceObjectMetadataItem) {
    throw new Error(doNotTranslate('Object not found.'));
  }

  const relationObjectMetadataIds: string[] = watch(
    'morphRelationObjectMetadataIds',
    [],
  );

  const relationObjectMetadataItems = relationObjectMetadataIds
    .map((relationObjectMetadataId) =>
      objectMetadataItems.find((item) => item.id === relationObjectMetadataId),
    )
    .filter(isDefined);

  return (
    <StyledContainer>
      <SettingsDataModelFieldRelationForm
        existingFieldMetadataId={existingFieldMetadataId}
        sourceObjectMetadataId={sourceObjectMetadataItem?.id}
        disabled={disabled}
        sourceFieldNameInput={sourceFieldNameInput}
        sourceObjectLabelSingular={sourceObjectMetadataItem.labelSingular}
        sourceObjectLabelPlural={sourceObjectMetadataItem.labelPlural}
        destinationObjectLabelPlural={
          relationObjectMetadataItems.length === 1
            ? relationObjectMetadataItems[0].labelPlural
            : undefined
        }
      />
      <SettingsDataModelFieldRelationJunctionForm
        objectNameSingular={objectNameSingular}
        existingFieldMetadataId={existingFieldMetadataId}
        disabled={disabled}
      />
    </StyledContainer>
  );
};
