import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useFormContext, useWatch } from 'react-hook-form';
import { isDefined, typedObjectEntries } from 'twenty-shared/utils';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { SETTINGS_WEBHOOK_FORM_DEFINITION } from '@/settings/developers/constants/SettingsWebhookFormDefinition';
import { type WebhookForm } from '@/settings/developers/types/WebhookForm';
import { type WebhookFormValues } from '@/settings/developers/validation-schemas/webhookFormSchema';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

type SettingsDevelopersWebhookFormAiProps = {
  isNewWebhook: boolean;
  roles: WebhookForm['roles'];
};

export const SettingsDevelopersWebhookFormAi = ({
  isNewWebhook,
  roles,
}: SettingsDevelopersWebhookFormAiProps) => {
  const { t } = useLingui();
  const { control, getValues, setValue, formState } =
    useFormContext<WebhookFormValues>();
  useWatch({ control });
  const { objectMetadataItems } = useObjectMetadataItems();

  const handleUpdate = (update: Partial<WebhookFormValues>) => {
    for (const [name, value] of typedObjectEntries(update)) {
      if (isDefined(value)) {
        setValue(name, value, {
          shouldDirty: true,
          shouldTouch: true,
          shouldValidate: true,
        });
      }
    }
  };

  return (
    <SettingsFormAi
      integration={buildSettingsFormAiIntegration<WebhookForm>({
        definition: SETTINGS_WEBHOOK_FORM_DEFINITION,
        form: { values: getValues(), objectMetadataItems, roles },
        formType: SettingsFormAiFormType.WEBHOOK,
        examplePrompt: isNewWebhook
          ? t`What should this webhook send, and where?`
          : t`What should change on this webhook?`,
        validationErrors: Object.entries(formState.errors).flatMap(
          ([field, error]) =>
            isNonEmptyString(error.message)
              ? [{ field, message: error.message }]
              : [],
        ),
        context: { isNewWebhook },
        onUpdate: handleUpdate,
      })}
    />
  );
};
