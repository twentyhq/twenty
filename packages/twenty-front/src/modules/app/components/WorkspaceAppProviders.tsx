import { PublishWorkflowAsMeDialog } from '@/workflow/run-identity/components/PublishWorkflowAsMeDialog';
import { StrictMode } from 'react';
import { Outlet } from 'react-router-dom';

import { AiChatProvider } from '@/ai-chat/instance/components/AiChatProvider';
import { TrackPageViewEffect } from '@/analytics/components/TrackPageViewEffect';
import { SharedAppProviders } from '@/app/components/SharedAppProviders';
import { InboxEffects } from '@/inbox/components/InboxEffects';
import { WorkspaceAppPageTitle } from '@/app/components/WorkspaceAppPageTitle';
import { CORE_RECORD_REFERENCE_FIELDS } from '@/app/constants/CoreRecordReferenceFields';
import { RECORD_FIELD_DISPLAY_OVERRIDES } from '@/app/constants/RecordFieldDisplayOverrides';
import { GotoHotkeysEffectsProvider } from '@/app/effect-components/GotoHotkeysEffectsProvider';
import { InitializeQueryParamStateEffect } from '@/app/effect-components/InitializeQueryParamStateEffect';
import { PageChangeEffect } from '@/app/effect-components/PageChangeEffect';
import { ApplicationsLoadEffect } from '@/applications/components/ApplicationsLoadEffect';
import { MyConnectedAccountsLoadEffect } from '@/accounts/components/MyConnectedAccountsLoadEffect';
import { AuthProvider } from '@/auth/components/AuthProvider';
import { SignOutOnOtherTabSignOutEffect } from '@/auth/effect-components/SignOutOnOtherTabSignOutEffect';
import { CaptchaProvider } from '@/captcha/components/CaptchaProvider';
import { RequestFreshCaptchaTokenEffect } from '@/captcha/components/RequestFreshCaptchaTokenEffect';
import { CommandMenuConfirmationModalManager } from '@/command-menu-item/confirmation-modal/components/CommandMenuConfirmationModalManager';
import { CommandRunner } from '@/command-menu-item/engine-command/components/CommandRunner';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { ErrorMessageEffect } from '@/error-handler/components/ErrorMessageEffect';
import { PromiseRejectionEffect } from '@/error-handler/components/PromiseRejectionEffect';
import { FrontComponentRendererPreloadEffect } from '@/front-components/components/FrontComponentRendererPreloadEffect';
import { IsMinimalMetadataReadyEffect } from '@/metadata-store/effect-components/IsMinimalMetadataReadyEffect';
import { MinimalMetadataLoadEffect } from '@/metadata-store/effect-components/MinimalMetadataLoadEffect';
import { UserMetadataProviderInitialEffect } from '@/metadata-store/effect-components/UserMetadataProviderInitialEffect';
import { ApolloCoreProvider } from '@/object-metadata/components/ApolloCoreProvider';
import { CoreRecordReferenceFieldsContext } from '@/object-record/record-field/ui/contexts/CoreRecordReferenceFieldsContext';
import { RecordFieldDisplayOverridesContext } from '@/object-record/record-field/ui/contexts/RecordFieldDisplayOverridesContext';
import { RecordCreationFormProvider } from '@/object-record/record-form/components/RecordCreationFormProvider';
import { RecordUpdateFormProvider } from '@/object-record/record-form/components/RecordUpdateFormProvider';
import { CompanyEnrichmentOnboardingEffect } from '@/onboarding/effect-components/CompanyEnrichmentOnboardingEffect';
import { ApolloAdminProvider } from '@/settings/admin-panel/apollo/components/ApolloAdminProvider';
import { EndTrialAfterPaymentMethodGater } from '@/settings/billing/components/EndTrialAfterPaymentMethodGater';
import { SSEProvider } from '@/sse-db-event/components/SSEProvider';
import { SupportChatEffect } from '@/support/components/SupportChatEffect';
import { DialogManager } from '@/ui/feedback/dialog-manager/components/DialogManager';
import { DialogComponentInstanceContext } from '@/ui/feedback/dialog-manager/contexts/DialogComponentInstanceContext';
import { AppToaster } from '@/ui/feedback/toast/components/AppToaster';
import { GlobalFilePreviewModal } from '@/ui/field/display/components/GlobalFilePreviewModal';
import { UserThemeProviderEffect } from '@/workspace-member/effect-components/UserThemeProviderEffect';
import { UserUiScaleProviderEffect } from '@/workspace-member/effect-components/UserUiScaleProviderEffect';
import { WorkspaceAppPageFavicon } from '@/app/components/WorkspaceAppPageFavicon';
import { UserContextProvider } from '@/users/components/UserContextProvider';
import { WorkspaceProviderEffect } from '@/workspace/components/WorkspaceProviderEffect';

export const WorkspaceAppProviders = () => {
  return (
    <SharedAppProviders>
      <UserMetadataProviderInitialEffect />
      <MinimalMetadataLoadEffect />
      <IsMinimalMetadataReadyEffect />
      <FrontComponentRendererPreloadEffect />
      <WorkspaceProviderEffect />
      <CaptchaProvider>
        <UserContextProvider>
          <AuthProvider>
            <ApolloCoreProvider>
              <ApolloAdminProvider>
                <SSEProvider>
                  <ApplicationsLoadEffect />
                  <MyConnectedAccountsLoadEffect />
                  <UserThemeProviderEffect />
                  <UserUiScaleProviderEffect />
                  <ContextStoreComponentInstanceContext.Provider
                    value={{ instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID }}
                  >
                    <AppToaster />
                    <ErrorMessageEffect />
                    <AiChatProvider>
                      <InboxEffects />
                      <DialogComponentInstanceContext.Provider
                        value={{ instanceId: 'dialog-manager' }}
                      >
                        <DialogManager>
                          <StrictMode>
                            <PromiseRejectionEffect />
                            <EndTrialAfterPaymentMethodGater />
                            <GotoHotkeysEffectsProvider />
                            <WorkspaceAppPageTitle />
                            <WorkspaceAppPageFavicon />
                            <CoreRecordReferenceFieldsContext.Provider
                              value={CORE_RECORD_REFERENCE_FIELDS}
                            >
                              <RecordFieldDisplayOverridesContext.Provider
                                value={RECORD_FIELD_DISPLAY_OVERRIDES}
                              >
                                <RecordCreationFormProvider>
                                  <RecordUpdateFormProvider>
                                    <Outlet />
                                    <GlobalFilePreviewModal />
                                    <CommandMenuConfirmationModalManager />
                                    <PublishWorkflowAsMeDialog />
                                    <CommandRunner />
                                  </RecordUpdateFormProvider>
                                </RecordCreationFormProvider>
                              </RecordFieldDisplayOverridesContext.Provider>
                            </CoreRecordReferenceFieldsContext.Provider>
                          </StrictMode>
                        </DialogManager>
                      </DialogComponentInstanceContext.Provider>
                    </AiChatProvider>
                  </ContextStoreComponentInstanceContext.Provider>
                  <SupportChatEffect />
                  <InitializeQueryParamStateEffect />
                  <TrackPageViewEffect />
                  <RequestFreshCaptchaTokenEffect />
                  <PageChangeEffect />
                  <CompanyEnrichmentOnboardingEffect />
                  <SignOutOnOtherTabSignOutEffect />
                </SSEProvider>
              </ApolloAdminProvider>
            </ApolloCoreProvider>
          </AuthProvider>
        </UserContextProvider>
      </CaptchaProvider>
    </SharedAppProviders>
  );
};
