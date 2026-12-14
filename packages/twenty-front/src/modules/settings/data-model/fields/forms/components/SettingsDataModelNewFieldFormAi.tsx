import { isNonEmptyString } from '@sniptt/guards';
import { useFormContext, useWatch } from 'react-hook-form';
import { isDefined, typedObjectEntries } from 'twenty-shared/utils';

import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { computeMetadataNameFromLabel } from '@/object-metadata/utils/computeMetadataNameFromLabel';
import { getErrorMessageFromError } from '@/object-metadata/utils/metadataLabelErrorMessages';
import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { FIELD_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/FieldNameMaximumLength';
import {
  buildNewFieldSettingsFormAiIntegration,
  type NewFieldSettingsFormAiValues,
} from '@/settings/data-model/fields/forms/utils/buildNewFieldSettingsFormAiIntegration';
import { useCountries } from '@/ui/input/components/internal/hooks/useCountries';
import { type FieldMetadataType } from '~/generated-metadata/graphql';

type SettingsDataModelNewFieldFormAiFormValues =
  NewFieldSettingsFormAiValues & {
    name: string;
  };

type SettingsDataModelNewFieldFormAiProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  fieldType: FieldMetadataType;
};

export const SettingsDataModelNewFieldFormAi = ({
  objectMetadataItem,
  fieldType,
}: SettingsDataModelNewFieldFormAiProps) => {
  const { control, getValues, setValue, formState } =
    useFormContext<SettingsDataModelNewFieldFormAiFormValues>();
  useWatch({ control });
  const { activeObjectMetadataItems } = useFilteredObjectMetadataItems();
  const countries = useCountries();
  const labelErrorMessage = getErrorMessageFromError(
    formState.errors.label?.message,
  );

  const handleUpdate = ({
    label,
    ...otherUpdates
  }: Partial<NewFieldSettingsFormAiValues>) => {
    if (isDefined(label)) {
      const truncatedLabel = label.slice(0, FIELD_NAME_MAXIMUM_LENGTH);

      setValue('name', computeMetadataNameFromLabel(truncatedLabel), {
        shouldDirty: true,
      });
      setValue('label', truncatedLabel, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }

    for (const [name, value] of typedObjectEntries(otherUpdates)) {
      if (isDefined(value)) {
        setValue(name, value, { shouldDirty: true, shouldValidate: true });
      }
    }
  };

  return (
    <SettingsFormAi
      integration={buildNewFieldSettingsFormAiIntegration({
        objectMetadataItem,
        objectMetadataItems: activeObjectMetadataItems,
        countries,
        fieldType,
        values: getValues(),
        validationErrors: isNonEmptyString(labelErrorMessage)
          ? [{ field: 'label', message: labelErrorMessage }]
          : [],
        onUpdate: handleUpdate,
      })}
    />
  );
};
