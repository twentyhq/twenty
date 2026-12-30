import { useLingui } from '@lingui/react/macro';
import { Controller, useFormContext } from 'react-hook-form';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';

import { SettingsDevelopersRoleSelector } from '@/settings/developers/components/SettingsDevelopersRoleSelector';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { TextArea } from '@/ui/input/components/TextArea';
import { WebhookEventsForm } from '@/webhooks/components/WebhookEventsForm';
import { WEBHOOK_FORM_DEFINITION } from '@/webhooks/constants/WebhookFormDefinition';
import { type WebhookFormValues } from '@/webhooks/validation-schemas/webhookFormSchema';
import { type GetWebhookRolesQuery } from '~/generated-metadata/graphql';

type WebhookFormSectionsProps = {
  instanceId: string;
  isNewWebhook: boolean;
  isReadOnly: boolean;
  roles: GetWebhookRolesQuery['getRoles'];
  updateOperation: (params: {
    index: number;
    field: 'object' | 'action';
    value: string | null;
  }) => void;
  removeOperation: (index: number) => void;
};

export const WebhookFormSections = ({
  instanceId,
  isNewWebhook,
  isReadOnly,
  roles,
  updateOperation,
  removeOperation,
}: WebhookFormSectionsProps) => {
  const { t } = useLingui();
  const { control } = useFormContext<WebhookFormValues>();

  return (
    <>
      <Section.Root>
        <Section.Header
          title={t(WEBHOOK_FORM_DEFINITION.targetUrl.label)}
          description={t`We will send a POST request to this endpoint for each new event in application/json format`}
        />
        <Controller
          name="targetUrl"
          control={control}
          render={({
            field: { onBlur, onChange, value },
            fieldState: { error, isDirty },
          }) => {
            return (
              <SettingsTextInput
                instanceId={`${instanceId}-target-url`}
                placeholder={t`https://example.com/webhook`}
                value={value}
                onChange={onChange}
                onBlur={() => {
                  if (isDirty || isDefined(error)) {
                    onBlur();
                  }
                }}
                error={error?.message}
                fullWidth
                autoFocus={isNewWebhook}
                disabled={isReadOnly}
              />
            );
          }}
        />
      </Section.Root>
      <Section.Root>
        <Section.Header
          title={t(WEBHOOK_FORM_DEFINITION.description.label)}
          description={t`We will send a POST request to this endpoint for each new event in application/json format.`}
        />
        <Controller
          name="description"
          control={control}
          render={({ field: { onChange, value } }) => (
            <TextArea
              textAreaId={`${instanceId}-description`}
              placeholder={t`Write a description`}
              minRows={4}
              maxRows={5}
              disabled={isReadOnly}
              value={value || ''}
              onChange={onChange}
            />
          )}
        />
      </Section.Root>
      <Section.Root>
        <Section.Header
          title={t(WEBHOOK_FORM_DEFINITION.operations.label)}
          description={t`Select the events you wish to send to this endpoint`}
        />
        <Controller
          name="operations"
          control={control}
          render={({ field: { value } }) => (
            <WebhookEventsForm
              events={value}
              updateOperation={updateOperation}
              removeOperation={removeOperation}
              disabled={isReadOnly}
            />
          )}
        />
      </Section.Root>
      <Section.Root>
        <Section.Header
          title={t(WEBHOOK_FORM_DEFINITION.roleId.label)}
          description={t`The role attached to this webhook.`}
        />
        <Controller
          name="roleId"
          control={control}
          render={({ field: { onChange, value } }) => (
            <SettingsDevelopersRoleSelector
              value={value}
              onChange={onChange}
              roles={roles}
              disabled={isReadOnly}
            />
          )}
        />
      </Section.Root>
      <Section.Root>
        <Section.Header
          title={t(WEBHOOK_FORM_DEFINITION.secret.label)}
          description={t`Optional secret used to compute the HMAC signature for webhook payloads`}
        />
        <Controller
          name="secret"
          control={control}
          render={({ field: { onChange, value } }) => (
            <SettingsTextInput
              instanceId={`${instanceId}-secret`}
              placeholder={t`Secret (optional)`}
              disabled={isReadOnly}
              value={value || ''}
              onChange={onChange}
              fullWidth
            />
          )}
        />
      </Section.Root>
    </>
  );
};
