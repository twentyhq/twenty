import { useLingui } from '@lingui/react/macro';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsBillingApplicationsSection } from '@/settings/billing/components/SettingsBillingApplicationsSection';
import { SettingsBillingCreditsSection } from '@/settings/billing/components/SettingsBillingCreditsSection';
import { SettingsBillingSubscriptionInfo } from '@/settings/billing/components/SettingsBillingSubscriptionInfo';
import { SettingsBillingTrialNoPaymentMethodBanner } from '@/settings/billing/components/SettingsBillingTrialNoPaymentMethodBanner';
import { SettingsBillingUserCreditsSection } from '@/settings/billing/components/SettingsBillingUserCreditsSection';
import { UpdatePaymentMethodModal } from '@/settings/billing/components/UpdatePaymentMethodModal';
import { SETTINGS_BILLING_PAGE } from '@/settings/billing/constants/SettingsBillingPage';
import { SETTINGS_BILLING_SECTION_IDS } from '@/settings/billing/constants/SettingsBillingSectionIds';
import { SETTINGS_BILLING_TAB_ID } from '@/settings/billing/constants/SettingsBillingTabId';
import { useBillingApplicationConnectedAccountOwners } from '@/settings/billing/hooks/useBillingApplicationConnectedAccountOwners';
import { useBillingApplicationInclusions } from '@/settings/billing/hooks/useBillingApplicationInclusions';
import { useCurrentBillingFlags } from '@/settings/billing/hooks/useCurrentBillingFlags';
import { useGetResourceCreditUsage } from '@/settings/billing/hooks/useGetResourceCreditUsage';
import { usePaymentMethodFlow } from '@/settings/billing/hooks/usePaymentMethodFlow';
import { billingHasPaymentMethodSelector } from '@/settings/billing/states/billingHasPaymentMethodSelector';
import { buildBillingApplicationRows } from '@/settings/billing/utils/buildBillingApplicationRows';
import { computeApplicationsSubscriptionCost } from '@/settings/billing/utils/computeApplicationsSubscriptionCost';
import { SettingsPageContainer } from '@/settings/components/SettingsPageContainer';
import { SettingsSectionAnchor } from '@/settings/components/SettingsSectionAnchor';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSubscriptionStatus } from '@/workspace/hooks/useSubscriptionStatus';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconCircleX, IconCreditCard } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import {
  ApplicationBillingPriceUnit,
  SubscriptionStatus,
} from '~/generated-metadata/graphql';

const BILLING_SECTIONS =
  SETTINGS_BILLING_PAGE.tabs[SETTINGS_BILLING_TAB_ID].sections;

const SETTINGS_BILLING_UPDATE_PAYMENT_MODAL_ID =
  'settings-billing-update-payment-modal';

export const SettingsBillingContent = () => {
  const { t } = useLingui();

  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  const currentBillingSubscription =
    currentWorkspace?.currentBillingSubscription;

  const subscriptionStatus = useSubscriptionStatus();
  const billingHasPaymentMethod = useAtomStateValue(
    billingHasPaymentMethodSelector,
  );

  const {
    shouldAddPaymentMethodInProduct,
    openPaymentMethodFlow,
    isPaymentMethodFlowDisabled,
    isBillingPortalSessionDisabled,
    openBillingPortal,
  } = usePaymentMethodFlow(SETTINGS_BILLING_UPDATE_PAYMENT_MODAL_ID);

  const { isGetResourceCreditUsageQueryLoaded: isUsageQueryLoaded } =
    useGetResourceCreditUsage();

  const { applicationSubscriptionItems } = computeApplicationsSubscriptionCost(
    currentBillingSubscription?.billingSubscriptionItems,
  );
  const { isYearlyPlan } = useCurrentBillingFlags();

  const connectedAccountOwnersBySubscriptionItemId =
    useBillingApplicationConnectedAccountOwners({
      skip: !applicationSubscriptionItems.some(
        ({ applicationPricePer }) =>
          applicationPricePer === ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
      ),
    });

  const applicationInclusions = useBillingApplicationInclusions({
    skip: !isDefined(currentBillingSubscription),
  });

  const displayTrialNoPaymentMethodCard =
    subscriptionStatus === SubscriptionStatus.Trialing &&
    billingHasPaymentMethod === false;

  const hasNotCanceledCurrentSubscription =
    isDefined(subscriptionStatus) &&
    subscriptionStatus !== SubscriptionStatus.Canceled;
  const hasScheduledCancellation =
    currentBillingSubscription?.status !== SubscriptionStatus.Canceled &&
    isDefined(currentBillingSubscription?.cancelAt);
  const canCancelCurrentSubscription =
    hasNotCanceledCurrentSubscription && !hasScheduledCancellation;

  return (
    <SettingsPageContainer>
      {displayTrialNoPaymentMethodCard && currentBillingSubscription && (
        <SettingsBillingTrialNoPaymentMethodBanner
          currentBillingSubscription={currentBillingSubscription}
        />
      )}
      {hasNotCanceledCurrentSubscription &&
        currentWorkspace &&
        currentBillingSubscription && (
          <SettingsBillingSubscriptionInfo
            currentWorkspace={currentWorkspace}
            currentBillingSubscription={currentBillingSubscription}
            onManageBilling={openBillingPortal}
            isManageBillingDisabled={isBillingPortalSessionDisabled}
            onUpdatePayment={openPaymentMethodFlow}
            isUpdatePaymentDisabled={isPaymentMethodFlowDisabled}
          />
        )}
      {hasNotCanceledCurrentSubscription &&
        currentWorkspace &&
        currentBillingSubscription &&
        isUsageQueryLoaded && (
          <SettingsBillingCreditsSection
            currentBillingSubscription={currentBillingSubscription}
            onManageBilling={openBillingPortal}
            isManageBillingDisabled={isBillingPortalSessionDisabled}
            onUpdatePayment={openPaymentMethodFlow}
            isUpdatePaymentDisabled={isPaymentMethodFlowDisabled}
          />
        )}
      {hasNotCanceledCurrentSubscription && (
        <SettingsBillingApplicationsSection
          applicationRows={buildBillingApplicationRows({
            applicationSubscriptionItems,
            applicationInclusions,
            connectedAccountOwnersBySubscriptionItemId,
          })}
          isYearlyPlan={isYearlyPlan}
        />
      )}
      {hasNotCanceledCurrentSubscription && (
        <SettingsBillingUserCreditsSection />
      )}
      <SettingsSectionAnchor
        sectionId={SETTINGS_BILLING_SECTION_IDS.BILLING_INFORMATION}
      >
        <Section.Root>
          <Section.Header
            title={t(
              BILLING_SECTIONS[SETTINGS_BILLING_SECTION_IDS.BILLING_INFORMATION]
                .label,
            )}
            description={t`Edit payment method, see your invoices and more`}
          />
          <Button
            startIcon={<IconCreditCard />}
            onClick={openBillingPortal}
            disabled={isBillingPortalSessionDisabled}
            variant="outline"
          >{t`View billing details`}</Button>
        </Section.Root>
      </SettingsSectionAnchor>
      {canCancelCurrentSubscription && (
        <Section.Root>
          <Section.Header
            title={t`Cancel your subscription`}
            description={t`Your workspace will be disabled`}
          />
          <Button
            startIcon={<IconCircleX />}
            onClick={openBillingPortal}
            disabled={isBillingPortalSessionDisabled}
            variant="outline"
            color="danger"
          >{t`Cancel Plan`}</Button>
        </Section.Root>
      )}
      {shouldAddPaymentMethodInProduct && (
        <UpdatePaymentMethodModal
          modalInstanceId={SETTINGS_BILLING_UPDATE_PAYMENT_MODAL_ID}
        />
      )}
    </SettingsPageContainer>
  );
};
