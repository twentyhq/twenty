import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { type CurrentWorkspace } from '@/auth/states/currentWorkspaceState';
import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { SettingsBillingSubscriptionInfoCard } from '@/settings/billing/components/internal/SettingsBillingSubscriptionInfoCard';
import { SettingsBillingSubscriptionInfoCardHeaderActions } from '@/settings/billing/components/internal/SettingsBillingSubscriptionInfoCardHeaderActions';
import { SettingsBillingSubscriptionInfoModals } from '@/settings/billing/components/internal/SettingsBillingSubscriptionInfoModals';
import { BILLING_MODAL_IDS } from '@/settings/billing/constants/BillingModalIds';
import { SETTINGS_BILLING_PERSONAL_AI_USAGE_COMPARISON_ROW } from '@/settings/billing/constants/SettingsBillingPersonalAiUsageComparisonRow';
import { useApplyBillingSubscriptionChange } from '@/settings/billing/hooks/useApplyBillingSubscriptionChange';
import { useApplyCurrentWorkspaceBillingUpdate } from '@/settings/billing/hooks/useApplyCurrentWorkspaceBillingUpdate';
import { useBillingSubscriptionChangeWording } from '@/settings/billing/hooks/useBillingSubscriptionChangeWording';
import { useBillingSubscriptionCost } from '@/settings/billing/hooks/useBillingSubscriptionCost';
import { useBillingWording } from '@/settings/billing/hooks/useBillingWording';
import { useCurrentBillingFlags } from '@/settings/billing/hooks/useCurrentBillingFlags';
import { useCurrentPlan } from '@/settings/billing/hooks/useCurrentPlan';
import { useCurrentResourceCredit } from '@/settings/billing/hooks/useCurrentResourceCredit';
import { useEndSubscriptionTrialPeriod } from '@/settings/billing/hooks/useEndSubscriptionTrialPeriod';
import { useGetResourceCreditUsage } from '@/settings/billing/hooks/useGetResourceCreditUsage';
import { useNextBillingPhase } from '@/settings/billing/hooks/useNextBillingPhase';
import { useNextInterval } from '@/settings/billing/hooks/useNextInterval';
import { useNextPlan } from '@/settings/billing/hooks/useNextPlan';
import { useSplitPhaseItemsInPrices } from '@/settings/billing/hooks/useSplitPhaseItemsInPrices';
import { billingHasPaymentMethodSelector } from '@/settings/billing/states/billingHasPaymentMethodSelector';
import { getMonthlyAmountFromBillingPeriodCents } from '@/settings/billing/utils/getMonthlyAmountFromBillingPeriodCents';
import { isSendInvoiceBillingSubscription } from '@/settings/billing/utils/isSendInvoiceBillingSubscription';
import { isSubscriptionPaymentOverdue } from '@/settings/billing/utils/isSubscriptionPaymentOverdue';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSubscriptionStatus } from '@/workspace/hooks/useSubscriptionStatus';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { useMutation } from '@apollo/client/react';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import {
  IconClockPlay,
  IconCoins,
  IconSparkles,
  IconTag,
} from 'twenty-ui/icon';
import {
  type BillingPlanKey,
  CancelSwitchResourceCreditPriceDocument,
  PermissionFlagType,
  SubscriptionInterval,
  SubscriptionStatus,
} from '~/generated-metadata/graphql';
import { beautifyExactDate } from '~/utils/date-utils';

export const SettingsBillingSubscriptionInfo = ({
  currentWorkspace,
  currentBillingSubscription,
  onManageBilling,
  isManageBillingDisabled,
  onUpdatePayment,
  isUpdatePaymentDisabled,
}: {
  currentWorkspace: CurrentWorkspace;
  currentBillingSubscription: NonNullable<
    CurrentWorkspace['currentBillingSubscription']
  >;
  onManageBilling: () => void;
  isManageBillingDisabled: boolean;
  onUpdatePayment: () => void;
  isUpdatePaymentDisabled: boolean;
}) => {
  const { i18n, t } = useLingui();
  const { formatNumber } = useNumberFormat();

  const { openDialog } = useDialog();

  const { enqueueToast } = useToast();

  const { applyCurrentWorkspaceBillingUpdate } =
    useApplyCurrentWorkspaceBillingUpdate();
  const {
    refetchResourceCreditUsage,
    isGetResourceCreditUsageQueryLoaded,
    getResourceCreditUsage,
  } = useGetResourceCreditUsage();

  const { currentResourceCreditBillingPrice } = useCurrentResourceCredit();

  const { currentPlan } = useCurrentPlan();
  const { isYearlyPlan, isMonthlyPlan } = useCurrentBillingFlags();
  const { splitPhaseItemsInPrices } = useSplitPhaseItemsInPrices();

  const { nextBillingPhase } = useNextBillingPhase();
  const { nextPlan } = useNextPlan();
  const { nextInterval } = useNextInterval();
  const nextResourceCreditPrice =
    splitPhaseItemsInPrices.nextResourceCreditPrice;
  const subscriptionStatus = useSubscriptionStatus();

  const currentInterval = currentBillingSubscription.interval;

  const currentCreditsByPeriod =
    currentResourceCreditBillingPrice?.creditAmount ?? null;

  const nextCreditsByPeriod = nextResourceCreditPrice?.creditAmount ?? null;

  const {
    getBeautifiedRenewDate,
    getBillingPlanLabel,
    getIntervalLabelAsAdjectiveCapitalize,
    hasSameLabelAsCurrentPlan,
  } = useBillingWording();
  const { getBillingSubscriptionChangeWording } =
    useBillingSubscriptionChangeWording();
  const {
    applyBillingSubscriptionChange,
    isApplyingBillingSubscriptionChange,
  } = useApplyBillingSubscriptionChange();

  const [cancelSwitchResourceCreditPrice] = useMutation(
    CancelSwitchResourceCreditPriceDocument,
  );

  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );

  const isTrialPeriod = subscriptionStatus === SubscriptionStatus.Trialing;
  const shouldUpdatePayment = isSubscriptionPaymentOverdue(subscriptionStatus);

  const scheduledCancellationDate = currentBillingSubscription.cancelAt;
  const isCancellationScheduled =
    currentBillingSubscription.status !== SubscriptionStatus.Canceled &&
    isDefined(scheduledCancellationDate);
  const scheduledCancellationDateLabel = isDefined(scheduledCancellationDate)
    ? beautifyExactDate(scheduledCancellationDate)
    : undefined;

  const canSwitchSubscription =
    subscriptionStatus !== SubscriptionStatus.PastDue &&
    !isCancellationScheduled;

  const { endTrialPeriod, isLoading: isEndTrialPeriodLoading } =
    useEndSubscriptionTrialPeriod();

  const billingHasPaymentMethod = useAtomStateValue(
    billingHasPaymentMethodSelector,
  );

  const startSubscriptionAfterPaymentMethodAdded = async () => {
    await endTrialPeriod({ skipPaymentMethodRedirect: true });
  };

  const hasPermissionToEndTrialPeriod = useHasPermissionFlag(
    PermissionFlagType.BILLING,
  );

  const {
    seats,
    perSeatAmountCents,
    seatsSubtotalCents,
    creditsSubtotalCents,
    applicationsCount,
    applicationsSubtotalCents,
    totalCents,
  } = useBillingSubscriptionCost();

  const formatCentsToDisplay = (cents: number | null | undefined) =>
    isDefined(cents) ? formatNumber(cents / 100, { decimals: 2 }) : undefined;

  const formatBillingPeriodCentsToMonthlyDisplay = (
    cents: number | null | undefined,
  ) =>
    isDefined(cents)
      ? formatNumber(
          getMonthlyAmountFromBillingPeriodCents({
            cents,
            isYearlyPlan: currentInterval === SubscriptionInterval.Year,
          }),
          { decimals: 2 },
        )
      : undefined;

  const perSeatPriceDisplay = formatCentsToDisplay(perSeatAmountCents);
  const displayedPerSeatPrice =
    formatBillingPeriodCentsToMonthlyDisplay(perSeatAmountCents);

  const totalDisplay = formatBillingPeriodCentsToMonthlyDisplay(totalCents);
  const seatsSubtotalDisplay =
    formatBillingPeriodCentsToMonthlyDisplay(seatsSubtotalCents);
  const creditsSubtotalDisplay =
    formatBillingPeriodCentsToMonthlyDisplay(creditsSubtotalCents);

  const totalRenewDate = isDefined(currentBillingSubscription.currentPeriodEnd)
    ? getBeautifiedRenewDate()
    : undefined;
  const displayedSubscriptionDate = isCancellationScheduled
    ? scheduledCancellationDateLabel
    : totalRenewDate;
  const subscriptionDateLabel = isCancellationScheduled
    ? t`End date`
    : t`Renewal date`;

  const isSendInvoice = isSendInvoiceBillingSubscription(
    currentBillingSubscription.collectionMethod,
  );

  const subscriptionDescription =
    isCancellationScheduled && isDefined(scheduledCancellationDateLabel)
      ? t`Your subscription is scheduled to end on ${scheduledCancellationDateLabel}. You will keep access until then`
      : isDefined(totalRenewDate)
        ? isSendInvoice
          ? t`Next invoice ${totalRenewDate}. Invoice amount may vary if you add members or credits between periods`
          : t`Next charge ${totalRenewDate}. Invoice amount may vary if you add members or credits between periods`
        : t`Invoice amount may vary if you add members or credits between periods`;

  const billingPlanLabel = getBillingPlanLabel(currentPlan.planKey);
  const planLabel = t`${billingPlanLabel} plan`;
  const intervalUnit =
    currentInterval === SubscriptionInterval.Month ? t`month` : t`year`;
  const startSubscriptionSubtitle = isSendInvoice
    ? t`We will activate your ${planLabel} and email your invoice now. Do you want to proceed?`
    : isDefined(perSeatPriceDisplay)
      ? t`We will activate your $${perSeatPriceDisplay}/user/${intervalUnit} ${planLabel}. Do you want to proceed?`
      : t`We will activate your ${planLabel}. Do you want to proceed?`;

  const statusDescriptor = (() => {
    if (isCancellationScheduled) {
      return {
        label: t`Ending`,
        tone: 'orange' as const,
      };
    }

    switch (currentBillingSubscription.status) {
      case SubscriptionStatus.Active:
        return { label: t`Active`, tone: 'blue' as const };
      case SubscriptionStatus.Trialing:
        return { label: t`Trial`, tone: 'sky' as const };
      case SubscriptionStatus.PastDue:
        return { label: t`Past due`, tone: 'red' as const };
      case SubscriptionStatus.Canceled:
        return { label: t`Canceled`, tone: 'gray' as const };
      case SubscriptionStatus.Incomplete:
        return { label: t`Incomplete`, tone: 'orange' as const };
      case SubscriptionStatus.IncompleteExpired:
        return { label: t`Incomplete expired`, tone: 'gray' as const };
      case SubscriptionStatus.Paused:
        return { label: t`Paused`, tone: 'gray' as const };
      case SubscriptionStatus.Unpaid:
        return { label: t`Unpaid`, tone: 'red' as const };
      default:
        return { label: t`Unknown`, tone: 'gray' as const };
    }
  })();

  const currentIntervalLabel = getIntervalLabelAsAdjectiveCapitalize(
    currentInterval === SubscriptionInterval.Month,
  );

  const seatsSubtotalValue = isDefined(seatsSubtotalDisplay)
    ? `$${seatsSubtotalDisplay}`
    : '-';
  const seatCountLabel = seats === 1 ? t`seat` : t`seats`;
  const seatsSubtotalDetails =
    isDefined(seats) && isDefined(displayedPerSeatPrice)
      ? t`(${seats} ${seatCountLabel} × $${displayedPerSeatPrice})`
      : undefined;

  const creditsSubtotalValue = isDefined(creditsSubtotalDisplay)
    ? `$${creditsSubtotalDisplay}`
    : '-';
  const currentCreditsByPeriodDisplay = isDefined(currentCreditsByPeriod)
    ? formatNumber(currentCreditsByPeriod, { decimals: 2 })
    : undefined;
  const creditsSubtotalDetails = isDefined(currentCreditsByPeriodDisplay)
    ? currentInterval === SubscriptionInterval.Month
      ? t`(${currentCreditsByPeriodDisplay} credits/month)`
      : t`(${currentCreditsByPeriodDisplay} credits/year)`
    : undefined;
  const applicationsSubtotalDisplay = formatBillingPeriodCentsToMonthlyDisplay(
    applicationsSubtotalCents,
  );
  const applicationsSubtotalValue =
    applicationsCount > 0
      ? isDefined(applicationsSubtotalDisplay)
        ? `$${applicationsSubtotalDisplay}`
        : '-'
      : undefined;
  const applicationCountLabel = applicationsCount === 1 ? t`app` : t`apps`;
  const applicationsSubtotalDetails = t`(${applicationsCount} ${applicationCountLabel})`;
  const totalValue = isDefined(totalDisplay) ? `$${totalDisplay}` : '-';
  const totalIntervalSubtitle = isDefined(totalDisplay)
    ? currentInterval === SubscriptionInterval.Month
      ? t`/month`
      : t`/month billed annually`
    : undefined;
  const scheduledChangeStartDate = isDefined(nextBillingPhase?.start_date)
    ? beautifyExactDate(nextBillingPhase.start_date * 1000)
    : undefined;

  const canDisplaySwitchToYearlyAction =
    !isCancellationScheduled &&
    !shouldUpdatePayment &&
    isMonthlyPlan &&
    (!nextInterval || currentInterval === nextInterval);
  const canDisplaySwitchToMonthlyAction =
    !isCancellationScheduled &&
    !shouldUpdatePayment &&
    isYearlyPlan &&
    (!nextInterval || currentInterval === nextInterval);
  const hasPlanUpgrade = isNonEmptyArray(currentPlan.upgradePlanKeys);
  const hasPlanSwitch =
    hasPlanUpgrade || isNonEmptyArray(currentPlan.downgradePlanKeys);
  const canComparePlans =
    hasPlanSwitch && (!nextPlan || currentPlan.planKey === nextPlan.planKey);
  const canCancelIntervalSwitch =
    isDefined(nextInterval) && currentInterval !== nextInterval;
  const canStartSubscription = isTrialPeriod && hasPermissionToEndTrialPeriod;
  const canCancelPlanSwitch =
    isDefined(nextPlan) && currentPlan.planKey !== nextPlan.planKey;

  const getScheduledPlanLabel = (planKey: BillingPlanKey) => {
    const scheduledPlanLabel = getBillingPlanLabel(planKey);

    return hasSameLabelAsCurrentPlan(planKey)
      ? t`${scheduledPlanLabel} (new)`
      : scheduledPlanLabel;
  };

  const scheduledChangeItems = [
    ...(nextPlan && currentPlan.planKey !== nextPlan.planKey
      ? [
          {
            Icon: IconTag,
            label: t`Plan`,
            value: getScheduledPlanLabel(nextPlan.planKey),
          },
        ]
      : []),
    ...(nextInterval && currentInterval !== nextInterval
      ? [
          {
            Icon: IconClockPlay,
            label: t`Billing interval`,
            value: getIntervalLabelAsAdjectiveCapitalize(
              nextInterval === SubscriptionInterval.Month,
            ),
          },
        ]
      : []),
    ...(isDefined(nextCreditsByPeriod) &&
    currentCreditsByPeriod !== nextCreditsByPeriod
      ? [
          {
            Icon: IconCoins,
            label: t`Credits`,
            value: t`${formatNumber(nextCreditsByPeriod, {
              decimals: 2,
            })} credits`,
          },
        ]
      : []),
  ];

  const personalAiUsageCell =
    SETTINGS_BILLING_PERSONAL_AI_USAGE_COMPARISON_ROW.plans[
      currentPlan.planKey
    ];

  const resourceCreditUsage = isGetResourceCreditUsageQueryLoaded
    ? getResourceCreditUsage()
    : undefined;
  const workspaceCreditsPerSeatPerMonth =
    isDefined(resourceCreditUsage) &&
    resourceCreditUsage.workspaceCreditsSeats > 0
      ? resourceCreditUsage.workspaceCreditsGrantedForSeats /
        resourceCreditUsage.workspaceCreditsSeats /
        (currentInterval === SubscriptionInterval.Year ? 12 : 1)
      : 0;
  const workspaceCreditsPerSeatPerMonthDisplay = formatNumber(
    workspaceCreditsPerSeatPerMonth,
    { decimals: 2 },
  );

  const includedPerSeatItems = [
    ...(currentBillingSubscription.hasUserCredits &&
    personalAiUsageCell.kind === 'text'
      ? [
          {
            Icon: IconSparkles,
            label: t`Personal AI usage`,
            value: i18n._(personalAiUsageCell.text),
          },
        ]
      : []),
    ...(workspaceCreditsPerSeatPerMonth > 0
      ? [
          {
            Icon: IconCoins,
            label: t`Workspace credits`,
            value: plural(workspaceCreditsPerSeatPerMonth, {
              one: `${workspaceCreditsPerSeatPerMonthDisplay} credit/month`,
              other: `${workspaceCreditsPerSeatPerMonthDisplay} credits/month`,
            }),
          },
        ]
      : []),
  ];

  const [isCancellingMeteredSwitch, setIsCancellingMeteredSwitch] =
    useState(false);

  const isAnyActionLoading =
    isApplyingBillingSubscriptionChange ||
    isCancellingMeteredSwitch ||
    isEndTrialPeriodLoading;

  const isSubscriptionActionDisabled =
    !canSwitchSubscription || isAnyActionLoading;

  const applyBillingUpdate = (
    billingUpdate: Parameters<typeof applyCurrentWorkspaceBillingUpdate>[0],
  ) => {
    applyCurrentWorkspaceBillingUpdate(billingUpdate, {
      onBillingUpdateApplied: refetchResourceCreditUsage,
    });
  };

  const runBillingAction = async ({
    action,
    getErrorMessage,
    getSuccessMessage,
    isLoading,
    setIsLoading,
  }: {
    action: () => Promise<void>;
    getErrorMessage: () => string;
    getSuccessMessage: () => string;
    isLoading: boolean;
    setIsLoading: (isLoading: boolean) => void;
  }) => {
    if (isAnyActionLoading || isLoading) {
      return;
    }

    setIsLoading(true);
    try {
      await action();

      enqueueToast({ status: 'success', children: getSuccessMessage() });
    } catch (error) {
      enqueueToast({ status: 'error', children: getErrorMessage() });

      if (!CombinedGraphQLErrors.is(error)) {
        throw error;
      }
    } finally {
      setIsLoading(false);
    }
  };

  const cancelResourceCreditSwitching = async () => {
    await runBillingAction({
      action: async () => {
        const { data } = await cancelSwitchResourceCreditPrice();

        if (
          isDefined(
            data?.cancelSwitchResourceCreditPrice?.currentBillingSubscription,
          )
        ) {
          applyBillingUpdate(data.cancelSwitchResourceCreditPrice);
        }
      },
      getErrorMessage: () => t`Error while cancelling credit pack switching.`,
      getSuccessMessage: () => t`Credit pack switching has been cancelled.`,
      isLoading: isCancellingMeteredSwitch,
      setIsLoading: setIsCancellingMeteredSwitch,
    });
  };

  return (
    <Section.Root>
      <Section.Header
        title={t`Subscription`}
        description={subscriptionDescription}
      />
      <SettingsBillingSubscriptionInfoCard
        applicationsSubtotalDetails={applicationsSubtotalDetails}
        applicationsSubtotalValue={applicationsSubtotalValue}
        billingEmail={currentWorkspace.billingCustomer?.stripeCustomerEmail}
        onBillingEmailClick={onManageBilling}
        isBillingEmailActionDisabled={isManageBillingDisabled}
        canDisplaySwitchToMonthlyAction={canDisplaySwitchToMonthlyAction}
        canDisplaySwitchToYearlyAction={canDisplaySwitchToYearlyAction}
        creditsSubtotalDetails={creditsSubtotalDetails}
        creditsSubtotalValue={creditsSubtotalValue}
        currentIntervalLabel={currentIntervalLabel}
        displayedSubscriptionDate={displayedSubscriptionDate}
        headerActions={
          <SettingsBillingSubscriptionInfoCardHeaderActions
            canCancelIntervalSwitch={canCancelIntervalSwitch}
            canCancelPlanSwitch={canCancelPlanSwitch}
            canComparePlans={canComparePlans}
            canStartSubscription={canStartSubscription}
            isComparePlansActionPrimary={hasPlanUpgrade && !isTrialPeriod}
            isCancellationScheduled={isCancellationScheduled}
            isEndTrialPeriodDisabled={
              isEndTrialPeriodLoading || isAnyActionLoading
            }
            isSubscriptionActionDisabled={isSubscriptionActionDisabled}
            isManageBillingDisabled={isManageBillingDisabled}
            isUpdatePaymentDisabled={isUpdatePaymentDisabled}
            onCancelIntervalSwitch={() =>
              openDialog(BILLING_MODAL_IDS.cancelSwitchBillingInterval)
            }
            onCancelPlanSwitch={() =>
              openDialog(BILLING_MODAL_IDS.cancelSwitchBillingPlan)
            }
            onEndTrialPeriod={() =>
              openDialog(BILLING_MODAL_IDS.endTrialPeriod)
            }
            onManageBilling={onManageBilling}
            onUpdatePayment={onUpdatePayment}
            shouldUpdatePayment={shouldUpdatePayment}
          />
        }
        includedPerSeatItems={includedPerSeatItems}
        isSubscriptionActionDisabled={isSubscriptionActionDisabled}
        onSwitchToMonthly={() =>
          openDialog(BILLING_MODAL_IDS.switchBillingIntervalToMonthly)
        }
        onSwitchToYearly={() =>
          openDialog(BILLING_MODAL_IDS.switchBillingIntervalToYearly)
        }
        planLabel={planLabel}
        scheduledChangeItems={scheduledChangeItems}
        scheduledChangeStartDate={scheduledChangeStartDate}
        seatsSubtotalDetails={seatsSubtotalDetails}
        seatsSubtotalValue={seatsSubtotalValue}
        statusDescriptor={statusDescriptor}
        subscriptionDateLabel={subscriptionDateLabel}
        totalIntervalSubtitle={totalIntervalSubtitle}
        totalValue={totalValue}
        totalWorkspaceMembersCount={currentWorkspace.workspaceMembersCount}
        workspaceMemberDefaultName={t`Workspace member`}
        workspaceMembers={currentWorkspaceMembers}
      />
      <SettingsBillingSubscriptionInfoModals
        billingHasPaymentMethod={billingHasPaymentMethod}
        cancelIntervalSwitchingWording={getBillingSubscriptionChangeWording({
          change: { type: 'CANCEL_INTERVAL_SWITCH' },
        })}
        cancelPlanSwitchingWording={getBillingSubscriptionChangeWording({
          change: { type: 'CANCEL_PLAN_SWITCH' },
        })}
        isApplyingSubscriptionChange={isApplyingBillingSubscriptionChange}
        isCancellingMeteredSwitch={isCancellingMeteredSwitch}
        isEndTrialPeriodLoading={isEndTrialPeriodLoading}
        onCancelIntervalSwitching={() =>
          applyBillingSubscriptionChange({ type: 'CANCEL_INTERVAL_SWITCH' })
        }
        onCancelPlanSwitching={() =>
          applyBillingSubscriptionChange({ type: 'CANCEL_PLAN_SWITCH' })
        }
        onCancelResourceCreditSwitching={cancelResourceCreditSwitching}
        onEndTrialPeriod={endTrialPeriod}
        onPaymentMethodAdded={startSubscriptionAfterPaymentMethodAdded}
        onSwitchInterval={() =>
          applyBillingSubscriptionChange({
            type: 'SWITCH_INTERVAL',
            targetInterval: isMonthlyPlan
              ? SubscriptionInterval.Year
              : SubscriptionInterval.Month,
          })
        }
        startSubscriptionSubtitle={startSubscriptionSubtitle}
        switchToMonthlyWording={getBillingSubscriptionChangeWording({
          change: {
            type: 'SWITCH_INTERVAL',
            targetInterval: SubscriptionInterval.Month,
          },
        })}
        switchToYearlyWording={getBillingSubscriptionChangeWording({
          change: {
            type: 'SWITCH_INTERVAL',
            targetInterval: SubscriptionInterval.Year,
          },
        })}
      />
    </Section.Root>
  );
};
