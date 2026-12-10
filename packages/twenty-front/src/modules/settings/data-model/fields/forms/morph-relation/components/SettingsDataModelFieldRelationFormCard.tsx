import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';
import { themeCssVariables } from 'twenty-ui/theme';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { SettingsPreviewCard } from '@/settings/components/SettingsPreviewCard';
import { RELATION_TYPES } from '@/settings/data-model/constants/RelationTypes';
import {
  SettingsDataModelFieldRelationForm,
  type SettingsDataModelFieldMorphRelationFormValues,
} from '@/settings/data-model/fields/forms/morph-relation/components/SettingsDataModelFieldRelationForm';
import { SettingsDataModelFieldRelationJunctionForm } from '@/settings/data-model/fields/forms/morph-relation/components/SettingsDataModelFieldRelationJunctionForm';
import { SettingsDataModelFieldRelationPreviewContent } from '@/settings/data-model/fields/forms/morph-relation/components/SettingsDataModelFieldRelationPreviewContent';
import { SettingsDataModelRelationPreviewImage } from '@/settings/data-model/fields/forms/morph-relation/components/SettingsDataModelFieldRelationPreviewImageCard';
import { SettingsDataModelRelationFieldPreviewSubWidget } from '@/settings/data-model/fields/preview/components/SettingsDataModelRelationFieldPreviewSubWidget';
import { useLingui } from '@lingui/react/macro';
import { useIsMobile } from 'twenty-ui/utilities';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { FieldMetadataType, RelationType } from '~/generated-metadata/graphql';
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
  sourceFieldNameInput?: ReactNode;
};

export const SettingsDataModelFieldRelationFormCard = ({
  existingFieldMetadataId,
  objectNameSingular,
  disabled = false,
  sourceFieldNameInput,
}: SettingsDataModelFieldRelationFormCardProps) => {
  const { t } = useLingui();
  const { watch } = useFormContext<
    SettingsDataModelFieldMorphRelationFormValues &
      SettingsDataModelFieldEditFormValues
  >();
  const isMobile = useIsMobile();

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

  const fallbackRelationObjectMetadataItem = objectMetadataItems[0];

  const relationType: RelationType = watch(
    'relationType',
    RelationType.ONE_TO_MANY,
  );

  const relationTypeConfig = RELATION_TYPES[relationType];

  const oppositeRelationType =
    relationType === RelationType.MANY_TO_ONE
      ? RelationType.ONE_TO_MANY
      : RelationType.MANY_TO_ONE;

  return (
    <StyledContainer>
      <SettingsPreviewCard
        isCoverHeightFixed={false}
        preview={
          <SettingsDataModelFieldRelationPreviewContent isMobile={isMobile}>
            <SettingsDataModelRelationFieldPreviewSubWidget
              fieldMetadataItem={{
                icon: watch('icon'),
                label: watch('label'),
                type: FieldMetadataType.RELATION,
                settings: {
                  relationType,
                  joinColumnName: 'previewJoinColumnId',
                },
              }}
              objectNameSingulars={[objectNameSingular]}
              fieldPreviewTargetObjectNameSingular={
                relationObjectMetadataItems[0]?.nameSingular ??
                fallbackRelationObjectMetadataItem.nameSingular
              }
              pluralizeLabel={
                watch('relationType') === RelationType.MANY_TO_ONE
              }
            />
            <SettingsDataModelRelationPreviewImage
              src={relationTypeConfig.imageSrc}
              flip={relationTypeConfig.isImageFlipped}
              alt={t(relationTypeConfig.label)}
              isMobile={isMobile}
            />
            <SettingsDataModelRelationFieldPreviewSubWidget
              fieldMetadataItem={{
                icon: watch('iconOnDestination'),
                label: watch('targetFieldLabel'),
                type: FieldMetadataType.RELATION,
                settings: {
                  relationType: oppositeRelationType,
                  joinColumnName: 'previewJoinColumnId',
                },
              }}
              objectNameSingulars={
                relationObjectMetadataItems.length > 0
                  ? relationObjectMetadataItems.map((item) => item.nameSingular)
                  : [fallbackRelationObjectMetadataItem.nameSingular]
              }
              fieldPreviewTargetObjectNameSingular={objectNameSingular}
              pluralizeLabel={
                watch('relationType') !== RelationType.MANY_TO_ONE
              }
            />
          </SettingsDataModelFieldRelationPreviewContent>
        }
      />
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
            : t`destination objects`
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
