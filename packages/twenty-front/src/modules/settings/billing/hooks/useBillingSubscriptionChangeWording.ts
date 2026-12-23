import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { SETTINGS_BILLING_SHORT_LOG_RETENTION_TEXT } from '@/settings/billing/constants/SettingsBillingShortLogRetentionText';
import { useBillingWording } from '@/settings/billing/hooks/useBillingWording';
import { useCurrentPlan } from '@/settings/billing/hooks/useCurrentPlan';
import { useFormatPrices } from '@/settings/billing/hooks/useFormatPrices';
import { useNextInterval } from '@/settings/billing/hooks/useNextInterval';
import { useNextPlan } from '@/settings/billing/hooks/useNextPlan';
import { usePlans } from '@/settings/billing/hooks/usePlans';
import { type BillingSubscriptionChange } from '@/settings/billing/types/BillingSubscriptionChange';
import { type BillingSubscriptionChangeWording } from '@/settings/billing/types/BillingSubscriptionChangeWording';
import { type SettingsBillingPlanInterval } from '@/settings/billing/types/SettingsBillingPlanComparison';
import { getDisplayedBillingPlanKeys } from '@/settings/billing/utils/getDisplayedBillingPlanKeys';
import { getFeatureLabelsLostOnPlanSwitch } from '@/settings/billing/utils/getFeatureLabelsLostOnPlanSwitch';
import { getSellableBillingPlanKeys } from '@/settings/billing/utils/getSellableBillingPlanKeys';
import { isBillingSubscriptionChangeImmediate } from '@/settings/billing/utils/isBillingSubscriptionChangeImmediate';
import { isBillingSubscriptionChangeUpgrade } from '@/settings/billing/utils/isBillingSubscriptionChangeUpgrade';
import { isLogRetentionShortenedOnPlanSwitch } from '@/settings/billing/utils/isLogRetentionShortenedOnPlanSwitch';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSubscriptionStatus } from '@/workspace/hooks/useSubscriptionStatus';
import { useLingui } from '@lingui/react/macro';
import {
  assertIsDefinedOrThrow,
  assertUnreachable,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import {
  type BillingPlanKey,
  SubscriptionInterval,
  SubscriptionStatus,
} from '~/generated-metadata/graphql';
import { formatDisplayList } from '~/utils/format/formatDisplayList';

type ChargeTiming = 'CURRENT' | 'NOW' | 'AFTER_TRIAL' | 'SCHEDULED';

export const useBillingSubscriptionChangeWording = () => {
  const { t } = useLingui();
  const { formatNumber } = useNumberFormat();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);

  assertIsDefinedOrThrow(currentWorkspace?.currentBillingSubscription);

  const currentInterval = currentWorkspace.currentBillingSubscription.interval;

  assertIsDefinedOrThrow(currentInterval);

  const { currentPlan } = useCurrentPlan();
  const currentPlanKey = currentPlan.planKey;
  const { listPlans } = usePlans();
  const displayedPlanKeys = getDisplayedBillingPlanKeys({
    comparedPlanKeys: getSellableBillingPlanKeys(listPlans()),
    currentPlanKey,
  });
  const { nextPlan } = useNextPlan();
  const { nextInterval } = useNextInterval();
  const upcomingPlanKey = nextPlan?.planKey ?? currentPlanKey;
  const upcomingInterval = nextInterval ?? currentInterval;
  const isPlanSwitchScheduled = upcomingPlanKey !== currentPlanKey;
  const isIntervalSwitchScheduled = upcomingInterval !== currentInterval;
  const subscriptionStatus = useSubscriptionStatus();
  const isTrialing = subscriptionStatus === SubscriptionStatus.Trialing;
  const { formatPrices } = useFormatPrices();
  const {
    getBeautifiedRenewDate,
    getBillingPlanLabel,
    getIntervalLabel,
    hasSameLabelAsCurrentPlan,
  } = useBillingWording();

  const getIntervalAdjective = (interval: SubscriptionInterval) =>
    getIntervalLabel(interval === SubscriptionInterval.Month, true);

  const getPriceLabel = ({
    interval,
    planKey,
  }: {
    interval: SubscriptionInterval;
    planKey: BillingPlanKey;
  }) => {
    const price = formatNumber(formatPrices[planKey][interval]);

    return interval === SubscriptionInterval.Year
      ? t`$${price} per user per month, billed annually`
      : t`$${price} per user per month`;
  };

  const getChargeSentence = ({
    interval,
    planKey,
    timing,
  }: {
    interval: SubscriptionInterval;
    planKey: BillingPlanKey;
    timing: ChargeTiming;
  }) => {
    const priceLabel = getPriceLabel({ interval, planKey });

    switch (timing) {
      case 'CURRENT':
        return t`You are charged ${priceLabel}.`;
      case 'NOW':
        return t`You will be charged ${priceLabel}.`;
      case 'AFTER_TRIAL':
        return t`When your trial ends, you will be charged ${priceLabel}.`;
      case 'SCHEDULED':
        return t`From ${getBeautifiedRenewDate()}, you will be charged ${priceLabel}.`;
      default:
        return assertUnreachable(timing);
    }
  };

  const getChargeTiming = (change: BillingSubscriptionChange): ChargeTiming => {
    if (isTrialing) {
      return 'AFTER_TRIAL';
    }

    return isBillingSubscriptionChangeImmediate({
      change,
      currentPlan,
      subscriptionStatus,
    })
      ? doNotTranslate('NOW')
      : 'SCHEDULED';
  };

  const isDowngradeToSameLabel = (planKey: BillingPlanKey) =>
    hasSameLabelAsCurrentPlan(planKey) &&
    currentPlan.downgradePlanKeys.includes(planKey);

  const getSwitchPlanLeadSentence = (
    change: Extract<BillingSubscriptionChange, { type: 'SWITCH_PLAN' }>,
  ) => {
    const planLabel = getBillingPlanLabel(change.targetPlanKey);
    const isNewVersionOfCurrentPlan = hasSameLabelAsCurrentPlan(
      change.targetPlanKey,
    );

    if (isTrialing) {
      return isNewVersionOfCurrentPlan
        ? t`Your plan moves to the new ${planLabel} plan immediately and your trial continues.`
        : t`Your plan switches to ${planLabel} immediately and your trial continues.`;
    }

    if (isDowngradeToSameLabel(change.targetPlanKey)) {
      return t`Your plan switches to the new ${planLabel} plan on ${getBeautifiedRenewDate()}, at the end of your current billing period.`;
    }

    if (currentPlan.downgradePlanKeys.includes(change.targetPlanKey)) {
      return t`Your plan switches to ${planLabel} on ${getBeautifiedRenewDate()}, at the end of your current billing period.`;
    }

    if (isNewVersionOfCurrentPlan) {
      return t`Your plan moves to the new ${planLabel} plan immediately, with a prorated charge for the rest of your current billing period.`;
    }

    return t`Your plan switches to ${planLabel} immediately, with a prorated charge for the rest of your current billing period.`;
  };

  const getSwitchPlanTitle = (
    change: Extract<BillingSubscriptionChange, { type: 'SWITCH_PLAN' }>,
  ) => {
    const planLabel = getBillingPlanLabel(change.targetPlanKey);

    if (isDowngradeToSameLabel(change.targetPlanKey)) {
      return t`Switch to the new ${planLabel} plan?`;
    }

    if (hasSameLabelAsCurrentPlan(change.targetPlanKey)) {
      return t`Move to the new ${planLabel} plan?`;
    }

    const isUpgrade = isBillingSubscriptionChangeUpgrade({
      change,
      currentPlan,
      upcomingInterval,
      upcomingPlanKey,
    });

    return isUpgrade ? t`Upgrade to ${planLabel}?` : t`Switch to ${planLabel}?`;
  };

  const getLostFeaturesNote = (targetPlanKey: BillingPlanKey) => {
    const lostFeatureLabels = getFeatureLabelsLostOnPlanSwitch({
      currentPlanKey,
      displayedPlanKeys,
      targetPlanKey,
    });

    if (!isNonEmptyArray(lostFeatureLabels)) {
      return undefined;
    }

    const planLabel = getBillingPlanLabel(targetPlanKey);
    const lostFeatures = formatDisplayList(
      lostFeatureLabels.map((featureLabel) => t(featureLabel)),
    );

    return hasSameLabelAsCurrentPlan(targetPlanKey)
      ? t`Not included in the new ${planLabel} plan: ${lostFeatures}.`
      : t`Not included in ${planLabel}: ${lostFeatures}.`;
  };

  const getLogRetentionNote = (targetPlanKey: BillingPlanKey) => {
    if (
      !isLogRetentionShortenedOnPlanSwitch({ currentPlanKey, targetPlanKey })
    ) {
      return undefined;
    }

    const targetLogRetention = t(SETTINGS_BILLING_SHORT_LOG_RETENTION_TEXT);

    return t`Log retention drops to ${targetLogRetention} and older logs are deleted.`;
  };

  const getSwitchIntervalLeadSentence = (
    targetInterval: SettingsBillingPlanInterval,
  ) => {
    if (isTrialing) {
      const intervalAdjective = getIntervalAdjective(targetInterval);

      return t`Your billing switches to ${intervalAdjective} immediately and your trial continues.`;
    }

    if (targetInterval === SubscriptionInterval.Year) {
      return t`Your billing switches to annual immediately. A new annual period starts today and the unused part of your current period is credited.`;
    }

    return t`Your billing switches to monthly on ${getBeautifiedRenewDate()}, at the end of your current billing period.`;
  };

  const getStepNote = (selectedInterval: SettingsBillingPlanInterval) => {
    const upcomingIntervalAdjective = getIntervalAdjective(upcomingInterval);
    const selectedIntervalAdjective = getIntervalAdjective(selectedInterval);

    return t`Billing stays ${upcomingIntervalAdjective}. To switch to ${selectedIntervalAdjective} billing, confirm this change first, then switch the billing interval as a second step.`;
  };

  const getSwitchPlanWording = ({
    change,
    selectedInterval,
  }: {
    change: Extract<BillingSubscriptionChange, { type: 'SWITCH_PLAN' }>;
    selectedInterval: SettingsBillingPlanInterval | undefined;
  }): BillingSubscriptionChangeWording => ({
    title: getSwitchPlanTitle(change),
    subtitle: [
      getSwitchPlanLeadSentence(change),
      getChargeSentence({
        interval: upcomingInterval,
        planKey: change.targetPlanKey,
        timing: getChargeTiming(change),
      }),
      getLostFeaturesNote(change.targetPlanKey),
      getLogRetentionNote(change.targetPlanKey),
      isDefined(selectedInterval) && selectedInterval !== upcomingInterval
        ? getStepNote(selectedInterval)
        : undefined,
    ]
      .filter(isDefined)
      .join(' '),
  });

  const getSwitchIntervalWording = (
    change: Extract<BillingSubscriptionChange, { type: 'SWITCH_INTERVAL' }>,
  ): BillingSubscriptionChangeWording => ({
    title:
      change.targetInterval === SubscriptionInterval.Year
        ? t`Upgrade to annual billing?`
        : t`Switch to monthly billing?`,
    subtitle: [
      getSwitchIntervalLeadSentence(change.targetInterval),
      getChargeSentence({
        interval: change.targetInterval,
        planKey: upcomingPlanKey,
        timing: getChargeTiming(change),
      }),
    ].join(' '),
  });

  const getCancelPlanSwitchWording = (): BillingSubscriptionChangeWording => {
    const upcomingPlanLabel = getBillingPlanLabel(upcomingPlanKey);
    const currentPlanLabel = getBillingPlanLabel(currentPlanKey);
    const upcomingIntervalAdjective = getIntervalAdjective(upcomingInterval);

    return {
      title: t`Cancel plan switching?`,
      subtitle: [
        ...(hasSameLabelAsCurrentPlan(upcomingPlanKey)
          ? [
              t`This cancels the scheduled switch to the new ${upcomingPlanLabel} plan on ${getBeautifiedRenewDate()}.`,
              t`You stay on your current ${currentPlanLabel} plan.`,
            ]
          : [
              t`This cancels the scheduled switch to ${upcomingPlanLabel} on ${getBeautifiedRenewDate()}.`,
              t`You stay on the ${currentPlanLabel} plan.`,
            ]),
        ...(isIntervalSwitchScheduled
          ? [
              t`Your scheduled switch to ${upcomingIntervalAdjective} billing on ${getBeautifiedRenewDate()} is kept.`,
              getChargeSentence({
                interval: upcomingInterval,
                planKey: currentPlanKey,
                timing: 'SCHEDULED',
              }),
            ]
          : [
              getChargeSentence({
                interval: currentInterval,
                planKey: currentPlanKey,
                timing: 'CURRENT',
              }),
            ]),
      ].join(' '),
    };
  };

  const getCancelIntervalSwitchWording =
    (): BillingSubscriptionChangeWording => {
      const upcomingIntervalAdjective = getIntervalAdjective(upcomingInterval);
      const currentIntervalAdjective = getIntervalAdjective(currentInterval);
      const currentPlanLabel = getBillingPlanLabel(currentPlanKey);
      const upcomingPlanLabel = getBillingPlanLabel(upcomingPlanKey);

      return {
        title: t`Cancel interval switching?`,
        subtitle: [
          t`This cancels the scheduled switch to ${upcomingIntervalAdjective} billing on ${getBeautifiedRenewDate()}.`,
          t`You keep ${currentIntervalAdjective} billing on the ${currentPlanLabel} plan.`,
          ...(isPlanSwitchScheduled
            ? [
                hasSameLabelAsCurrentPlan(upcomingPlanKey)
                  ? t`Your scheduled switch to the new ${upcomingPlanLabel} plan on ${getBeautifiedRenewDate()} is kept.`
                  : t`Your scheduled switch to ${upcomingPlanLabel} on ${getBeautifiedRenewDate()} is kept.`,
                getChargeSentence({
                  interval: currentInterval,
                  planKey: upcomingPlanKey,
                  timing: 'SCHEDULED',
                }),
              ]
            : [
                getChargeSentence({
                  interval: currentInterval,
                  planKey: currentPlanKey,
                  timing: 'CURRENT',
                }),
              ]),
        ].join(' '),
      };
    };

  const getBillingSubscriptionChangeWording = ({
    change,
    selectedInterval,
  }: {
    change: BillingSubscriptionChange;
    selectedInterval?: SettingsBillingPlanInterval;
  }): BillingSubscriptionChangeWording => {
    switch (change.type) {
      case 'SWITCH_PLAN':
        return getSwitchPlanWording({ change, selectedInterval });
      case 'SWITCH_INTERVAL':
        return getSwitchIntervalWording(change);
      case 'CANCEL_PLAN_SWITCH':
        return getCancelPlanSwitchWording();
      case 'CANCEL_INTERVAL_SWITCH':
        return getCancelIntervalSwitchWording();
      default:
        return assertUnreachable(change);
    }
  };

  return { getBillingSubscriptionChangeWording };
};
