import { useFormContext, useWatch } from 'react-hook-form';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined, typedObjectEntries } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { buildIndexSettingsFormAiIntegration } from '@/settings/data-model/indexes/forms/utils/buildIndexSettingsFormAiIntegration';
import { type SettingsObjectNewIndexFormValues } from '@/settings/data-model/indexes/forms/validation-schemas/settingsObjectNewIndexFormSchema';

type SettingsObjectNewIndexFormAiProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  indexableFields: FieldMetadataItem[];
  hasReachedCustomIndexLimit: boolean;
};

export const SettingsObjectNewIndexFormAi = ({
  objectMetadataItem,
  indexableFields,
  hasReachedCustomIndexLimit,
}: SettingsObjectNewIndexFormAiProps) => {
  const { control, getValues, setValue } =
    useFormContext<SettingsObjectNewIndexFormValues>();
  useWatch({ control });

  const handleUpdate = (update: Partial<SettingsObjectNewIndexFormValues>) => {
    for (const [name, value] of typedObjectEntries(update)) {
      if (isDefined(value)) {
        setValue(name, value, { shouldDirty: true, shouldValidate: true });
      }
    }
  };

  return (
    <SettingsFormAi
      integration={buildIndexSettingsFormAiIntegration({
        objectMetadataItem,
        indexableFields,
        values: getValues(),
        validationErrors: hasReachedCustomIndexLimit
          ? [
              {
                field: null,
                message: doNotTranslate(
                  'This object has as many custom indexes as it can have, so this one cannot be saved until another is deleted.',
                ),
              },
            ]
          : [],
        onUpdate: handleUpdate,
      })}
    />
  );
};
