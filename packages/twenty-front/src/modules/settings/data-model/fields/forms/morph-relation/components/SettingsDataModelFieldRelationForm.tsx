import { StyledSettingsDataModelFieldFormColumn } from '@/settings/data-model/fields/forms/components/StyledSettingsDataModelFieldFormColumn';
import { StyledSettingsDataModelFieldFormColumns } from '@/settings/data-model/fields/forms/components/StyledSettingsDataModelFieldFormColumns';
import { StyledSettingsDataModelFieldFormLabel } from '@/settings/data-model/fields/forms/components/StyledSettingsDataModelFieldFormLabel';
import { type ReactNode } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { z } from 'zod';

import { SettingsMorphRelationMultiSelect } from '@/settings/components/SettingsMorphRelationMultiSelect';
import { FIELD_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/FieldNameMaximumLength';
import { RELATION_TYPES } from '@/settings/data-model/constants/RelationTypes';
import { useFieldMetadataItemDisableFieldEdition } from '@/settings/data-model/fields/forms/morph-relation/hooks/useFieldMetadataItemDisableFieldEdition';
import { useRelationSettingsFormDefaultValuesTargetFieldMetadata } from '@/settings/data-model/fields/forms/morph-relation/hooks/useRelationSettingsFormDefaultValuesTargetFieldMetadata';
import { useRelationSettingsFormInitialTargetObjectMetadatas } from '@/settings/data-model/fields/forms/morph-relation/hooks/useRelationSettingsFormInitialTargetObjectMetadatas';

import { useFieldMetadataItemById } from '@/object-metadata/hooks/useFieldMetadataItemById';

import { IconPicker } from '@/ui/input/components/IconPicker';
import { Select } from '@/ui/input/components/Select';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { useIsMobile } from 'twenty-ui/utilities';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';
import { RelationType } from '~/generated-metadata/graphql';

const StyledContainer = styled.div`
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledSelectsContainer = styled.div<{ isMobile: boolean }>`
  display: grid;
  gap: ${themeCssVariables.spacing[4]};
  grid-template-columns: ${({ isMobile }) => (isMobile ? '1fr' : '1fr 1fr')};
  margin-bottom: ${themeCssVariables.spacing[4]};
`;
const StyledInputsContainer = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  width: 100%;
`;

export const settingsDataModelFieldMorphRelationFormSchema = z.object({
  morphRelationObjectMetadataIds: z.array(z.uuid()).min(1),
  relationType: z.enum(
    Object.keys(RELATION_TYPES) as [RelationType, ...RelationType[]],
  ),
  targetFieldLabel: z.string().min(1),
  iconOnDestination: z.string().min(1),
  settings: z
    .object({
      junctionTargetFieldId: z.string().optional(),
    })
    .catchall(z.unknown())
    .optional(),
});

export type SettingsDataModelFieldMorphRelationFormValues = z.infer<
  typeof settingsDataModelFieldMorphRelationFormSchema
>;

type SettingsDataModelFieldRelationFormProps = {
  sourceObjectMetadataId: string;
  existingFieldMetadataId: string;
  disabled?: boolean;
  sourceFieldNameInput?: ReactNode;
  sourceObjectLabelSingular?: string;
  sourceObjectLabelPlural?: string;
  destinationObjectLabelPlural?: string;
};

export const SettingsDataModelFieldRelationForm = ({
  existingFieldMetadataId,
  sourceObjectMetadataId,
  disabled = false,
  sourceFieldNameInput,
  sourceObjectLabelSingular,
  sourceObjectLabelPlural,
  destinationObjectLabelPlural,
}: SettingsDataModelFieldRelationFormProps) => {
  const { t } = useLingui();
  const { control, watch } = useFormContext();

  const currentIds = watch('morphRelationObjectMetadataIds') as
    | string[]
    | undefined;

  const isSelfInDestinationForMorphRelation =
    isDefined(currentIds) &&
    currentIds.length > 1 &&
    currentIds.includes(sourceObjectMetadataId);

  const { fieldMetadataItem: existingFieldMetadataItem } =
    useFieldMetadataItemById(existingFieldMetadataId);

  const disableRelationEdition = isDefined(existingFieldMetadataItem);
  const disableFieldEdition = useFieldMetadataItemDisableFieldEdition(
    existingFieldMetadataItem,
  );

  const initialRelationObjectMetadataItems =
    useRelationSettingsFormInitialTargetObjectMetadatas({
      fieldMetadataItem: existingFieldMetadataItem,
      sourceObjectMetadataId,
    });

  const initialRelationType =
    existingFieldMetadataItem?.relation?.type ?? RelationType.ONE_TO_MANY;

  const { label: defaultLabelOnDestination, icon: defaultIconOnDestination } =
    useRelationSettingsFormDefaultValuesTargetFieldMetadata({
      fieldMetadataItem: existingFieldMetadataItem,
      objectMetadataItem: initialRelationObjectMetadataItems[0],
      relationType: initialRelationType,
    });

  const initialMorphRelationsObjectMetadataIds =
    initialRelationObjectMetadataItems.map(
      (relationObjectMetadataItem) => relationObjectMetadataItem.id,
    );
  const isMobile = useIsMobile();

  const relationTypeOptions = Object.entries(RELATION_TYPES).map(
    ([value, { label, Icon }]) => ({
      label: t(label),
      value: value as RelationType,
      Icon,
    }),
  );

  const isSentenceLayout = isDefined(sourceFieldNameInput);

  const relationTypeLabel = isSentenceLayout
    ? t`Each ${sourceObjectLabelSingular}`
    : t`Relation type`;

  const destinationLabel = isSentenceLayout ? t`Of` : t`Object destination`;

  const relationTypeSelect = (
    <Controller
      name="relationType"
      control={control}
      defaultValue={initialRelationType}
      render={({ field: { onChange, value } }) => (
        <Select
          label={relationTypeLabel}
          dropdownId="relation-type-select"
          fullWidth
          disabled={disabled || disableRelationEdition}
          value={value}
          options={relationTypeOptions}
          onChange={onChange}
        />
      )}
    />
  );

  const destinationSelect = (
    <Controller
      name="morphRelationObjectMetadataIds"
      control={control}
      defaultValue={initialMorphRelationsObjectMetadataIds}
      render={({ field: { onChange, value } }) => (
        <SettingsMorphRelationMultiSelect
          label={destinationLabel}
          dropdownId="object-destination-select"
          fullWidth
          disabled={disableRelationEdition}
          selectedObjectMetadataIds={value}
          withSearchInput={true}
          onChange={onChange}
          error={
            isSelfInDestinationForMorphRelation
              ? t`Relations cannot include the source object when multiple destinations are selected.`
              : undefined
          }
        />
      )}
    />
  );

  const destinationFieldInputs = (
    <StyledInputsContainer>
      <Controller
        name="iconOnDestination"
        control={control}
        defaultValue={defaultIconOnDestination}
        render={({ field: { onChange, value } }) => (
          <IconPicker
            disabled={disabled || disableFieldEdition}
            dropdownId="field-destination-icon-picker"
            selectedIconKey={value ?? undefined}
            onChange={({ iconKey }) => onChange(iconKey)}
            variant="outline"
          />
        )}
      />
      <Controller
        name="targetFieldLabel"
        control={control}
        defaultValue={defaultLabelOnDestination}
        render={({ field: { onChange, value } }) => (
          <SettingsTextInput
            instanceId="relation-field-label"
            disabled={disabled || disableFieldEdition}
            placeholder={t`Field name`}
            value={value}
            onChange={onChange}
            fullWidth
            maxLength={FIELD_NAME_MAXIMUM_LENGTH}
          />
        )}
      />
    </StyledInputsContainer>
  );

  if (isSentenceLayout) {
    return (
      <StyledContainer>
        <StyledSelectsContainer isMobile={isMobile}>
          {relationTypeSelect}
          {destinationSelect}
        </StyledSelectsContainer>
        <StyledSettingsDataModelFieldFormColumns isMobile={isMobile}>
          <StyledSettingsDataModelFieldFormColumn>
            <StyledSettingsDataModelFieldFormLabel>{t`Name on ${sourceObjectLabelPlural}`}</StyledSettingsDataModelFieldFormLabel>
            {sourceFieldNameInput}
          </StyledSettingsDataModelFieldFormColumn>
          <StyledSettingsDataModelFieldFormColumn>
            <StyledSettingsDataModelFieldFormLabel>
              {t`Name on ${destinationObjectLabelPlural}`}
            </StyledSettingsDataModelFieldFormLabel>
            {destinationFieldInputs}
          </StyledSettingsDataModelFieldFormColumn>
        </StyledSettingsDataModelFieldFormColumns>
      </StyledContainer>
    );
  }

  return (
    <StyledContainer>
      <StyledSelectsContainer isMobile={isMobile}>
        {relationTypeSelect}
        {destinationSelect}
      </StyledSelectsContainer>
      <StyledSettingsDataModelFieldFormLabel>{t`Field on destination`}</StyledSettingsDataModelFieldFormLabel>
      {destinationFieldInputs}
    </StyledContainer>
  );
};
