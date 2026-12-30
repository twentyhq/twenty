import { useLingui } from '@lingui/react/macro';
import { useFormContext, useWatch } from 'react-hook-form';
import { isDefined, typedObjectEntries } from 'twenty-shared/utils';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { getSettingsFormAiValidationErrors } from '@/settings-form-ai/utils/getSettingsFormAiValidationErrors';
import { WEBHOOK_FORM_DEFINITION } from '@/webhooks/constants/WebhookFormDefinition';
import { type WebhookForm } from '@/webhooks/types/WebhookForm';
import { type WebhookFormValues } from '@/webhooks/validation-schemas/webhookFormSchema';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

type WebhookFormAiProps = {
  isNewWebhook: boolean;
  roles: WebhookForm['roles'];
};

export const WebhookFormAi = ({ isNewWebhook, roles }: WebhookFormAiProps) => {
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
        definition: WEBHOOK_FORM_DEFINITION,
        form: { values: getValues(), objectMetadataItems, roles },
        formType: SettingsFormAiFormType.WEBHOOK,
        examplePrompt: isNewWebhook
          ? t`What should this webhook send, and where?`
          : t`What should change on this webhook?`,
        validationErrors: getSettingsFormAiValidationErrors(formState.errors),
        context: { isNewWebhook },
        onUpdate: handleUpdate,
      })}
    />
  );
};
