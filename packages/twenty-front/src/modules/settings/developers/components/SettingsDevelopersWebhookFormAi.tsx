import { isNonEmptyString } from '@sniptt/guards';
import { useFormContext, useWatch } from 'react-hook-form';
import { isDefined, typedObjectEntries } from 'twenty-shared/utils';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import {
  buildWebhookSettingsFormAiIntegration,
  type WebhookSettingsFormAiValues,
} from '@/settings/developers/utils/buildWebhookSettingsFormAiIntegration';
import { type WebhookFormValues } from '@/settings/developers/validation-schemas/webhookFormSchema';
import { type Role } from '~/generated-metadata/graphql';

type SettingsDevelopersWebhookFormAiProps = {
  isNewWebhook: boolean;
  roles: Pick<Role, 'id' | 'label' | 'canBeAssignedToApiKeys'>[];
};

export const SettingsDevelopersWebhookFormAi = ({
  isNewWebhook,
  roles,
}: SettingsDevelopersWebhookFormAiProps) => {
  const { control, getValues, setValue, formState } =
    useFormContext<WebhookFormValues>();
  useWatch({ control });
  const { objectMetadataItems } = useObjectMetadataItems();
  const targetUrlErrorMessage = formState.errors.targetUrl?.message;

  const handleUpdate = (update: Partial<WebhookSettingsFormAiValues>) => {
    for (const [name, value] of typedObjectEntries(update)) {
      if (isDefined(value)) {
        setValue(name, value, { shouldDirty: true, shouldValidate: true });
      }
    }
  };

  return (
    <SettingsFormAi
      integration={buildWebhookSettingsFormAiIntegration({
        values: getValues(),
        isNewWebhook,
        objectMetadataItems,
        roles,
        validationErrors: isNonEmptyString(targetUrlErrorMessage)
          ? [{ field: 'targetUrl', message: targetUrlErrorMessage }]
          : [],
        onUpdate: handleUpdate,
      })}
    />
  );
};
