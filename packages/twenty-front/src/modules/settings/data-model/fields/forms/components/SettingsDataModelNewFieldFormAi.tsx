import { useFormContext, useWatch } from 'react-hook-form';
import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { computeMetadataNameFromLabel } from '@/object-metadata/utils/computeMetadataNameFromLabel';
import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import {
  buildNewFieldSettingsFormAiIntegration,
  type NewFieldSettingsFormAiValues,
} from '@/settings/data-model/fields/forms/utils/buildNewFieldSettingsFormAiIntegration';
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
  const { control, setValue, formState } =
    useFormContext<SettingsDataModelNewFieldFormAiFormValues>();
  const [label, icon] = useWatch({ control, name: ['label', 'icon'] });
  const labelErrorMessage = formState.errors.label?.message;

  const handleUpdate = (update: Partial<NewFieldSettingsFormAiValues>) => {
    if (isDefined(update.label)) {
      setValue('name', computeMetadataNameFromLabel(update.label), {
        shouldDirty: true,
      });
      setValue('label', update.label, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }

    if (isDefined(update.icon)) {
      setValue('icon', update.icon, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  };

  return (
    <SettingsFormAi
      integration={buildNewFieldSettingsFormAiIntegration({
        objectMetadataItem,
        fieldType,
        values: { label, icon },
        validationErrors: isDefined(labelErrorMessage)
          ? [{ field: 'label', message: labelErrorMessage }]
          : [],
        onUpdate: handleUpdate,
      })}
    />
  );
};
