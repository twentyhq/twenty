import { useLingui } from '@lingui/react/macro';
import { useFormContext, useWatch } from 'react-hook-form';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined, typedObjectEntries } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { SETTINGS_OBJECT_INDEX_FORM_DEFINITION } from '@/settings/data-model/indexes/forms/constants/SettingsObjectIndexFormDefinition';
import { type SettingsObjectIndexForm } from '@/settings/data-model/indexes/forms/types/SettingsObjectIndexForm';
import { getIndexSettingsFormAiContext } from '@/settings/data-model/indexes/forms/utils/getIndexSettingsFormAiContext';
import { type SettingsObjectNewIndexFormValues } from '@/settings/data-model/indexes/forms/validation-schemas/settingsObjectNewIndexFormSchema';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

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
  const { t } = useLingui();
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
      integration={buildSettingsFormAiIntegration<SettingsObjectIndexForm>({
        definition: SETTINGS_OBJECT_INDEX_FORM_DEFINITION,
        form: { values: getValues(), indexableFields },
        formType: SettingsFormAiFormType.INDEX,
        examplePrompt: t`Which query should be faster?`,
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
        context: getIndexSettingsFormAiContext({
          objectMetadataItem,
          indexableFields,
        }),
        onUpdate: handleUpdate,
      })}
    />
  );
};
