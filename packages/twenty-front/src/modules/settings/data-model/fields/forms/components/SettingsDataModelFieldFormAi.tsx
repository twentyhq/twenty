import { useFormContext, useWatch } from 'react-hook-form';
import { isDefined, typedObjectEntries } from 'twenty-shared/utils';

import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { computeMetadataNameFromLabel } from '@/object-metadata/utils/computeMetadataNameFromLabel';
import { getErrorMessageFromError } from '@/object-metadata/utils/metadataLabelErrorMessages';
import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { useCanUseSettingsFormAi } from '@/settings-form-ai/hooks/useCanUseSettingsFormAi';
import { getSettingsFormAiValidationErrors } from '@/settings-form-ai/utils/getSettingsFormAiValidationErrors';
import { FIELD_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/FieldNameMaximumLength';
import {
  buildFieldSettingsFormAiIntegration,
  type FieldSettingsFormAiValues,
} from '@/settings/data-model/fields/forms/utils/buildFieldSettingsFormAiIntegration';
import { type FieldMetadataType } from '~/generated-metadata/graphql';

type SettingsDataModelFieldFormAiFormValues = FieldSettingsFormAiValues & {
  name: string;
  isLabelSyncedWithName?: boolean;
};

type SettingsDataModelFieldFormAiProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  fieldType: FieldMetadataType;
  fieldMetadataItem?: FieldMetadataItem;
};

export const SettingsDataModelFieldFormAi = ({
  objectMetadataItem,
  fieldType,
  fieldMetadataItem,
}: SettingsDataModelFieldFormAiProps) => {
  const { control, getValues, setValue, formState } =
    useFormContext<SettingsDataModelFieldFormAiFormValues>();
  const canUseSettingsFormAi = useCanUseSettingsFormAi();
  useWatch({ control, disabled: !canUseSettingsFormAi });
  const { activeObjectMetadataItems } = useFilteredObjectMetadataItems();
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();
  const isCustomField =
    isDefined(fieldMetadataItem) && getIsMetadataItemCustom(fieldMetadataItem);

  const handleUpdate = ({
    label,
    ...otherUpdates
  }: Partial<FieldSettingsFormAiValues>) => {
    if (isDefined(label)) {
      const truncatedLabel = label.slice(0, FIELD_NAME_MAXIMUM_LENGTH);

      if (
        !isDefined(fieldMetadataItem) ||
        (isCustomField && getValues('isLabelSyncedWithName'))
      ) {
        setValue('name', computeMetadataNameFromLabel(truncatedLabel), {
          shouldDirty: true,
        });
      }
      setValue('label', truncatedLabel, {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
    }

    for (const [name, value] of typedObjectEntries(otherUpdates)) {
      if (isDefined(value)) {
        setValue(name, value, {
          shouldDirty: true,
          shouldTouch: true,
          shouldValidate: true,
        });
      }
    }
  };

  if (!canUseSettingsFormAi) {
    return null;
  }

  return (
    <SettingsFormAi
      integration={buildFieldSettingsFormAiIntegration({
        objectMetadataItem,
        objectMetadataItems: activeObjectMetadataItems,
        existingFieldMetadataItem: isDefined(fieldMetadataItem)
          ? { ...fieldMetadataItem, isCustom: isCustomField }
          : undefined,
        fieldType,
        values: getValues(),
        validationErrors: getSettingsFormAiValidationErrors(
          formState.errors,
        ).map(({ field, message }) => ({
          field,
          message: getErrorMessageFromError(message) || message,
        })),
        onUpdate: handleUpdate,
      })}
    />
  );
};
