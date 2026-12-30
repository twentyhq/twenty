import { InlineBanner } from 'twenty-ui/components/feedback';
import { AiChatInlineBanner } from '@/ai-chat/components/AiChatInlineBanner';
import { useAiChatInstanceOrThrow } from '@/ai-chat/hooks/useAiChatInstanceOrThrow';
import { useOpenAskAiThread } from '@/ai-chat/threads/hooks/useOpenAskAiThread';
import { buildAskAiThreadRedirectPath } from '@/ai-chat/utils/buildAskAiThreadRedirectPath';
import { useCreditUpgradeDialog } from '@/settings/billing/hooks/useCreditUpgradeDialog';
import { useEndTrialPeriodModal } from '@/settings/billing/hooks/useEndTrialPeriodModal';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useSubscriptionStatus } from '@/workspace/hooks/useSubscriptionStatus';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useLocation } from 'react-router-dom';
import {
  PermissionFlagType,
  SubscriptionStatus,
} from '~/generated-metadata/graphql';

const AI_CHAT_END_TRIAL_PERIOD_MODAL_ID = 'ai-chat-end-trial-period-modal';
const AI_CHAT_UPGRADE_CREDIT_PLAN_MODAL_ID =
  'ai-chat-upgrade-credit-plan-modal';

export const AiChatWorkspaceCreditsExhaustedBanner = () => {
  const { t } = useLingui();
  const subscriptionStatus = useSubscriptionStatus();
  const location = useLocation();
  const { threadId } = useAiChatInstanceOrThrow();
  const { openAskAiThread } = useOpenAskAiThread();

  const hasPermissionToManageBilling = useHasPermissionFlag(
    PermissionFlagType.BILLING,
  );

  const isTrialing = subscriptionStatus === SubscriptionStatus.Trialing;

  const {
    endTrialPeriodButtonTitle,
    openEndTrialPeriodModal,
    isEndTrialPeriodLoading,
    endTrialPeriodModal,
  } = useEndTrialPeriodModal({
    modalInstanceId: AI_CHAT_END_TRIAL_PERIOD_MODAL_ID,
    startSubscriptionButtonTitle: t`Subscribe Now`,
    finalRedirectPath: buildAskAiThreadRedirectPath({
      pathname: location.pathname,
      search: location.search,
      threadId,
    }),
    onSubscriptionStartedAfterPaymentMethodAdded: () => {
      if (isNonEmptyString(threadId)) {
        openAskAiThread(threadId);
      }
    },
  });

  const {
    canUpgradeCreditPlan,
    openCreditUpgradeDialog,
    isUpgrading,
    creditUpgradeDialog,
  } = useCreditUpgradeDialog({
    dialogId: AI_CHAT_UPGRADE_CREDIT_PLAN_MODAL_ID,
  });

  if (!hasPermissionToManageBilling) {
    return (
      <AiChatInlineBanner>{t`AI usage limit reached. Ask an admin to upgrade the plan.`}</AiChatInlineBanner>
    );
  }

  const action = isTrialing ? (
    <InlineBanner.Action
      onClick={openEndTrialPeriodModal}
      disabled={isEndTrialPeriodLoading}
    >
      {endTrialPeriodButtonTitle}
    </InlineBanner.Action>
  ) : canUpgradeCreditPlan ? (
    <InlineBanner.Action
      onClick={openCreditUpgradeDialog}
      disabled={isUpgrading}
    >
      {t`Upgrade`}
    </InlineBanner.Action>
  ) : undefined;

  return (
    <>
      <AiChatInlineBanner action={action}>
        {isTrialing || canUpgradeCreditPlan
          ? t`You’ve reached your AI usage limit.`
          : t`AI usage limit reached. Contact support to upgrade.`}
      </AiChatInlineBanner>
      {isTrialing ? endTrialPeriodModal : creditUpgradeDialog}
    </>
  );
};
