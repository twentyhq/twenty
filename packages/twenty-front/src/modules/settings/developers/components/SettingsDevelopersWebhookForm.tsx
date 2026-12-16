import { ToastOnQueryErrorEffect } from '@/apollo/components/ToastOnQueryErrorEffect';
import { SETTINGS_DEVELOPERS_PAGE } from '@/settings/developers/constants/SettingsDevelopersPage';
import { Controller, FormProvider } from 'react-hook-form';

import { SaveAndCancelButtons } from '@/settings/components/SaveAndCancelButtons/SaveAndCancelButtons';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsSkeletonLoader } from '@/settings/components/SettingsSkeletonLoader';
import { type WebhookFormMode } from '@/settings/developers/constants/WebhookFormMode';
import { SettingsDevelopersRoleSelector } from '@/settings/developers/components/SettingsDevelopersRoleSelector';
import { SettingsDevelopersWebhookDefaultRoleEffect } from '@/settings/developers/components/SettingsDevelopersWebhookDefaultRoleEffect';
import { SettingsDevelopersWebhookFormAi } from '@/settings/developers/components/SettingsDevelopersWebhookFormAi';
import { useWebhookForm } from '@/settings/developers/hooks/useWebhookForm';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { TextArea } from '@/ui/input/components/TextArea';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { SettingsPageLayout } from '@/settings/components/layout/SettingsPageLayout';
import { Trans, useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import {
  getSettingsPath,
  getUrlHostnameOrThrow,
  isDefined,
  isValidUrl,
} from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';
import { SETTINGS_DEVELOPERS_TABS } from '@/settings/developers/constants/SettingsDevelopersTabs';
import { SETTINGS_WEBHOOK_FORM_DEFINITION } from '@/settings/developers/constants/SettingsWebhookFormDefinition';
import { SettingsDatabaseEventsForm } from '@/settings/components/SettingsDatabaseEventsForm';

const DELETE_WEBHOOK_MODAL_ID = 'delete-webhook-modal';

type SettingsDevelopersWebhookFormProps = {
  webhookId?: string;
  mode: WebhookFormMode;
};

export const SettingsDevelopersWebhookForm = ({
  webhookId,
  mode,
}: SettingsDevelopersWebhookFormProps) => {
  const { t } = useLingui();
  const navigate = useNavigateSettings();
  const { openDialog } = useDialog();
  const {
    formConfig,
    loading,
    canSave,
    handleSave,
    updateOperation,
    removeOperation,
    handleDelete,
    isCreationMode,
    roles,
    error,
  } = useWebhookForm({ webhookId, mode });

  const getTitle = () => {
    if (isCreationMode) {
      return t`New Webhook`;
    }

    const targetUrl = formConfig.watch('targetUrl');
    if (isDefined(targetUrl) && isValidUrl(targetUrl.trim())) {
      return getUrlHostnameOrThrow(targetUrl);
    }
  };

  if (loading || isDefined(error)) {
    return (
      <>
        <ToastOnQueryErrorEffect
          error={error}
          message={t`Failed to load webhook`}
        />
        <SettingsSkeletonLoader />
      </>
    );
  }

  const descriptionTextAreaId = `${webhookId}-description`;
  const targetUrlTextInputId = `${webhookId}-target-url`;
  const secretTextInputId = `${webhookId}-secret`;

  return (
    // oxlint-disable-next-line react/jsx-props-no-spreading
    <FormProvider {...formConfig}>
      <SettingsDevelopersWebhookDefaultRoleEffect
        defaultRoleId={roles[0]?.id}
      />
      <SettingsPageLayout
        title={getTitle()}
        links={[
          {
            children: t`Workspace`,
            href: getSettingsPath(SettingsPath.General),
          },
          {
            children: t(SETTINGS_DEVELOPERS_PAGE.label),
            href: getSettingsPath(
              SettingsPath.Developers,
              undefined,
              undefined,
              SETTINGS_DEVELOPERS_TABS.TABS_IDS.WEBHOOKS,
            ),
          },
          { children: isCreationMode ? t`New` : getTitle() },
        ]}
        actionButton={
          <SaveAndCancelButtons
            isSaveDisabled={!canSave}
            isCancelDisabled={formConfig.formState.isSubmitting}
            onCancel={() =>
              navigate(
                SettingsPath.Developers,
                undefined,
                undefined,
                undefined,
                SETTINGS_DEVELOPERS_TABS.TABS_IDS.WEBHOOKS,
              )
            }
            onSave={formConfig.handleSubmit(handleSave)}
          />
        }
        floatingContent={
          <SettingsDevelopersWebhookFormAi
            key={webhookId}
            isNewWebhook={isCreationMode}
            roles={roles}
          />
        }
      >
        <SettingsPageContainer>
          <Section.Root>
            <Section.Header
              title={t(SETTINGS_WEBHOOK_FORM_DEFINITION.targetUrl.label)}
              description={t`We will send a POST request to this endpoint for each new event in application/json format`}
            />
            <Controller
              name="targetUrl"
              control={formConfig.control}
              render={({
                field: { onBlur, onChange, value },
                fieldState: { error, isDirty },
              }) => {
                return (
                  <SettingsTextInput
                    instanceId={targetUrlTextInputId}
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
                    autoFocus={isCreationMode}
                  />
                );
              }}
            />
          </Section.Root>
          <Section.Root>
            <Section.Header
              title={t(SETTINGS_WEBHOOK_FORM_DEFINITION.description.label)}
              description={t`We will send a POST request to this endpoint for each new event in application/json format.`}
            />
            <Controller
              name="description"
              control={formConfig.control}
              render={({ field: { onChange, value } }) => (
                <TextArea
                  textAreaId={descriptionTextAreaId}
                  placeholder={t`Write a description`}
                  minRows={4}
                  maxRows={5}
                  value={value || ''}
                  onChange={onChange}
                />
              )}
            />
          </Section.Root>
          <Section.Root>
            <Section.Header
              title={t(SETTINGS_WEBHOOK_FORM_DEFINITION.operations.label)}
              description={t`Select the events you wish to send to this endpoint`}
            />
            <Controller
              name="operations"
              control={formConfig.control}
              render={({ field: { value } }) => (
                <SettingsDatabaseEventsForm
                  events={value}
                  updateOperation={updateOperation}
                  removeOperation={removeOperation}
                />
              )}
            />
          </Section.Root>
          <Section.Root>
            <Section.Header
              title={t(SETTINGS_WEBHOOK_FORM_DEFINITION.roleId.label)}
              description={t`The role attached to this webhook.`}
            />
            <Controller
              name="roleId"
              control={formConfig.control}
              render={({ field: { onChange, value } }) => (
                <SettingsDevelopersRoleSelector
                  value={value}
                  onChange={onChange}
                  roles={roles}
                />
              )}
            />
          </Section.Root>
          <Section.Root>
            <Section.Header
              title={t(SETTINGS_WEBHOOK_FORM_DEFINITION.secret.label)}
              description={t`Optional secret used to compute the HMAC signature for webhook payloads`}
            />
            <Controller
              name="secret"
              control={formConfig.control}
              render={({ field: { onChange, value } }) => (
                <SettingsTextInput
                  instanceId={secretTextInputId}
                  placeholder={t`Secret (optional)`}
                  value={value || ''}
                  onChange={onChange}
                  fullWidth
                />
              )}
            />
          </Section.Root>
          {!isCreationMode && (
            <Section.Root>
              <Section.Header
                title={t`Danger zone`}
                description={t`Delete this webhook`}
              />
              <Button
                startIcon={<IconTrash />}
                onClick={() => openDialog(DELETE_WEBHOOK_MODAL_ID)}
                variant="outline"
                color="danger"
              >{t`Delete`}</Button>
            </Section.Root>
          )}
        </SettingsPageContainer>
      </SettingsPageLayout>
      {!isCreationMode && (
        <ConfirmationDialog
          confirmationPlaceholder={t`yes`}
          confirmationValue={t`yes`}
          dialogId={DELETE_WEBHOOK_MODAL_ID}
          title={t`Delete webhook`}
          subtitle={
            <Trans>
              Please type "yes" to confirm you want to delete this webhook.
            </Trans>
          }
          onConfirmClick={handleDelete}
          confirmButtonText={t`Delete`}
        />
      )}
    </FormProvider>
  );
};
