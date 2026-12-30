import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { FormProvider } from 'react-hook-form';
import { AppPath } from 'twenty-shared/types';
import {
  getUrlHostnameOrThrow,
  isDefined,
  isValidUrl,
} from 'twenty-shared/utils';
import { IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

import { ToastOnQueryErrorEffect } from '@/apollo/components/ToastOnQueryErrorEffect';
import { CoreWebhookDeleteConfirmationDialog } from '@/object-core/webhooks/components/CoreWebhookDeleteConfirmationDialog';
import { CORE_WEBHOOK_DELETE_DIALOG_ID } from '@/object-core/webhooks/constants/CoreWebhookDeleteDialogId';
import { useCoreWebhookPermissions } from '@/object-core/webhooks/hooks/useCoreWebhookPermissions';
import { getCoreWebhookBreadcrumbLinks } from '@/object-core/webhooks/utils/getCoreWebhookBreadcrumbLinks';
import { SaveAndCancelButtons } from '@/settings/components/SaveAndCancelButtons/SaveAndCancelButtons';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';
import { PageCardLayout } from '@/ui/layout/page/components/PageCardLayout';
import { PageTitle } from '@/ui/utilities/page-title/components/PageTitle';
import { WebhookDefaultRoleEffect } from '@/webhooks/components/WebhookDefaultRoleEffect';
import { WebhookFormAi } from '@/webhooks/components/WebhookFormAi';
import { WebhookFormSections } from '@/webhooks/components/WebhookFormSections';
import { type WebhookFormMode } from '@/webhooks/constants/WebhookFormMode';
import { useWebhookForm } from '@/webhooks/hooks/useWebhookForm';
import { useNavigateApp } from '~/hooks/useNavigateApp';
import { PageContentSkeletonLoader } from '~/loading/components/PageContentSkeletonLoader';
import { useNavigateToNotFoundOnLoadFailure } from '~/pages/settings/ai/hooks/useNavigateToNotFoundOnLoadFailure';

const StyledFloatingContentAnchor = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  position: relative;
`;

type CoreWebhookContentProps = {
  mode: WebhookFormMode;
  webhookId?: string;
};

export const CoreWebhookContent = ({
  mode,
  webhookId,
}: CoreWebhookContentProps) => {
  const { t } = useLingui();
  const navigate = useNavigateApp();
  const { openDialog } = useDialog();
  const { canCreate, canUpdate, canDelete } = useCoreWebhookPermissions();
  const {
    formConfig,
    loading,
    isNotFound,
    canSave,
    handleSave,
    updateOperation,
    removeOperation,
    isCreationMode,
    roles,
    error,
  } = useWebhookForm({ webhookId, mode });

  const canEditForm = isCreationMode ? canCreate : canUpdate;

  useNavigateToNotFoundOnLoadFailure({
    hasFailedToLoad: isNotFound,
    notFoundMessage: t`Webhook not found`,
  });

  if (loading || isDefined(error) || isNotFound) {
    return (
      <>
        <ToastOnQueryErrorEffect
          error={error}
          message={t`Failed to load webhook`}
        />
        <PageContentSkeletonLoader />
      </>
    );
  }

  const targetUrl = formConfig.watch('targetUrl').trim();
  const webhookTitle = isValidUrl(targetUrl)
    ? getUrlHostnameOrThrow(targetUrl)
    : t`Untitled`;
  const title = isCreationMode ? t`New Webhook` : webhookTitle;

  return (
    // oxlint-disable-next-line react/jsx-props-no-spreading
    <FormProvider {...formConfig}>
      <WebhookDefaultRoleEffect defaultRoleId={roles[0]?.id} />
      <PageTitle title={title} />
      <PageCardLayout
        header={
          <PageCardHeader
            links={getCoreWebhookBreadcrumbLinks([{ children: title }])}
            actionButton={
              <>
                {canEditForm && (
                  <SaveAndCancelButtons
                    isSaveDisabled={!canSave}
                    isCancelDisabled={formConfig.formState.isSubmitting}
                    onCancel={() => navigate(AppPath.WebhookIndexPage)}
                    onSave={formConfig.handleSubmit(handleSave)}
                  />
                )}
                {!isCreationMode && canDelete && (
                  <Button
                    size="sm"
                    variant="outline"
                    startIcon={<IconTrash />}
                    onClick={() => openDialog(CORE_WEBHOOK_DELETE_DIALOG_ID)}
                  >{t`Delete`}</Button>
                )}
                <SidePanelToggleButton />
              </>
            }
          />
        }
      >
        <StyledFloatingContentAnchor>
          <SettingsPageContainer>
            <WebhookFormSections
              instanceId={webhookId ?? 'new-webhook'}
              isNewWebhook={isCreationMode}
              isReadOnly={!canEditForm}
              roles={roles}
              updateOperation={updateOperation}
              removeOperation={removeOperation}
            />
          </SettingsPageContainer>
          {canEditForm && (
            <WebhookFormAi isNewWebhook={isCreationMode} roles={roles} />
          )}
        </StyledFloatingContentAnchor>
      </PageCardLayout>
      {isDefined(webhookId) && canDelete && (
        <CoreWebhookDeleteConfirmationDialog webhookId={webhookId} />
      )}
    </FormProvider>
  );
};
