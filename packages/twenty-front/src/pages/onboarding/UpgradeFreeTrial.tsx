import { verifyEmailRedirectPathState } from '@/auth/states/verifyEmailRedirectPathState';
import { useAuth } from '@/auth/hooks/useAuth';
import { billingCheckoutSessionState } from '@/auth/states/billingCheckoutSessionState';
import { currentUserState } from '@/auth/states/currentUserState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { calendarBookingPageIdState } from '@/client-config/states/calendarBookingPageIdState';
import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { OnboardingRewardMainButton } from '@/onboarding/components/OnboardingRewardMainButton';
import { OnboardingStepAnimatedItem } from '@/onboarding/components/OnboardingStepAnimatedItem';
import { StyledOnboardingContentBlock } from '@/onboarding/components/StyledOnboardingContentBlock';
import { StyledOnboardingStepHeading } from '@/onboarding/components/StyledOnboardingStepHeading';
import { StyledOnboardingStepPage } from '@/onboarding/components/StyledOnboardingStepPage';
import { StyledOnboardingStepSubtitle } from '@/onboarding/components/StyledOnboardingStepSubtitle';
import { StyledOnboardingStepTitle } from '@/onboarding/components/StyledOnboardingStepTitle';
import { OnboardingPlanCard } from '@/onboarding/components/upgrade-free-trial/OnboardingPlanCard';
import { CAL_LINK } from '@/onboarding/constants/CalLink';
import { OnboardingPlanTag } from '@/onboarding/components/upgrade-free-trial/OnboardingPlanTag';
import { useSetOnboardingUpgradeTrialFreeCredits } from '@/onboarding/hooks/useSetOnboardingUpgradeTrialFreeCredits';
import { isOnboardingCheckoutPendingState } from '@/onboarding/states/isOnboardingCheckoutPendingState';
import { onboardingCreditsProgressSelector } from '@/onboarding/states/selectors/onboardingCreditsProgressSelector';
import { formatOnboardingCredits } from '@/onboarding/utils/formatOnboardingCredits';
import { BILLING_PLAN_LABELS } from '@/settings/billing/constants/BillingPlanLabels';
import { useBaseLicensedPriceByPlanKeyAndInterval } from '@/settings/billing/hooks/useBaseLicensedPriceByPlanKeyAndInterval';
import { useHandleCheckoutSession } from '@/settings/billing/hooks/useHandleCheckoutSession';
import { usePlans } from '@/settings/billing/hooks/usePlans';
import { useStripeAppearance } from '@/settings/billing/hooks/useStripeAppearance';
import { useStripePromise } from '@/settings/billing/hooks/useStripePromise';
import { useSubmitSubscriptionPayment } from '@/settings/billing/hooks/useSubmitSubscriptionPayment';
import { getCheckoutPlanKeyOrThrow } from '@/settings/billing/utils/getCheckoutPlanKeyOrThrow';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { styled } from '@linaria/react';
import { addDays } from 'date-fns';
import { Trans, useLingui } from '@lingui/react/macro';
import { Elements, PaymentElement } from '@stripe/react-stripe-js';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { IconCalendarEvent, IconCoins } from 'twenty-ui/icon';
import { Button, RadioGroup } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import {
  type Billing,
  type BillingPlanKey,
  SubscriptionInterval,
} from '~/generated-metadata/graphql';
import { formatDate } from '~/utils/date-utils';

const StyledSubtitleEmphasis = styled.span`
  color: ${themeCssVariables.font.color.primary};
`;

const StyledCards = styled(StyledOnboardingContentBlock)`
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledFooter = styled(StyledOnboardingContentBlock)`
  align-items: center;
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledLinkGroup = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: center;

  > span {
    background-color: ${themeCssVariables.font.color.extraLight};
    border-radius: 50%;
    corner-shape: round;
    height: 2px;
    width: 2px;
  }
`;

type UpgradeFreeTrialProps = {
  billing: Billing;
};

type UpgradeFreeTrialSubmitButtonProps = {
  plan: BillingPlanKey;
  recurringInterval: SubscriptionInterval;
  creditsReward: number;
};

const UpgradeFreeTrialSubmitButton = ({
  plan,
  recurringInterval,
  creditsReward,
}: UpgradeFreeTrialSubmitButtonProps) => {
  const { t } = useLingui();

  const { submit, isSubmitting, isStripeReady } = useSubmitSubscriptionPayment({
    plan,
    recurringInterval,
  });

  const setIsOnboardingCheckoutPending = useSetAtomState(
    isOnboardingCheckoutPendingState,
  );
  const setOnboardingUpgradeTrialFreeCredits =
    useSetOnboardingUpgradeTrialFreeCredits();

  const handleSubmit = () => {
    setOnboardingUpgradeTrialFreeCredits(true);
    setIsOnboardingCheckoutPending(true);
    void submit();
  };

  return (
    <OnboardingRewardMainButton
      label={t`Continue`}
      creditsReward={creditsReward}
      onClick={handleSubmit}
      isLoading={isSubmitting}
      disabled={!isStripeReady || isSubmitting}
    />
  );
};

type UpgradeFreeTrialSubtitleProps = {
  isTrialAvailable: boolean;
  trialDuration?: number;
};

const UpgradeFreeTrialSubtitle = ({
  isTrialAvailable,
  trialDuration,
}: UpgradeFreeTrialSubtitleProps) => {
  if (!isTrialAvailable) {
    return <Trans>Insert your billing details to subscribe.</Trans>;
  }

  if (isDefined(trialDuration)) {
    return (
      <Trans>
        Insert your billing details to get a {trialDuration}-day{' '}
        <StyledSubtitleEmphasis>free</StyledSubtitleEmphasis> trial and more AI
        credits
      </Trans>
    );
  }

  return (
    <Trans>
      Insert your billing details to get a{' '}
      <StyledSubtitleEmphasis>free</StyledSubtitleEmphasis> trial and more AI
      credits
    </Trans>
  );
};

type UpgradeFreeTrialContentProps = {
  billing: Billing;
  planKey: BillingPlanKey;
  isPaymentAvailable: boolean;
  isTrialAvailable: boolean;
  trialDuration?: number;
};

const UpgradeFreeTrialContent = ({
  billing,
  planKey,
  isPaymentAvailable,
  isTrialAvailable,
  trialDuration,
}: UpgradeFreeTrialContentProps) => {
  const { t } = useLingui();

  const { getBaseLicensedPriceByPlanKeyAndInterval } =
    useBaseLicensedPriceByPlanKeyAndInterval();

  const upgradeCreditsReward = useAtomStateValue(
    onboardingCreditsProgressSelector,
  ).rewardCreditsByStep.upgradeTrial;
  const { numberFormat, formatNumber } = useNumberFormat();
  const formattedUpgradeCreditsReward = formatOnboardingCredits(
    upgradeCreditsReward,
    numberFormat,
  );
  const [billingCheckoutSession, setBillingCheckoutSession] = useAtomState(
    billingCheckoutSessionState,
  );

  const calendarBookingPageId = useAtomStateValue(calendarBookingPageIdState);
  const customerEmail = useAtomStateValue(currentUserState)?.email;

  const { signOut } = useAuth();

  const baseProductPrice = getBaseLicensedPriceByPlanKeyAndInterval(
    planKey,
    billingCheckoutSession.interval,
  );

  const withoutCreditCardTrialPeriod = billing.trialPeriods.find(
    (trialPeriod) =>
      !trialPeriod.isCreditCardRequired && trialPeriod.duration !== 0,
  );

  const { handleCheckoutSession, isSubmitting: isCheckoutSubmitting } =
    useHandleCheckoutSession({
      recurringInterval: billingCheckoutSession.interval,
      plan: planKey,
      requirePaymentMethod: billingCheckoutSession.requirePaymentMethod,
      successUrlPath: AppPath.PlanRequiredSuccess,
    });

  const setIsOnboardingCheckoutPending = useSetAtomState(
    isOnboardingCheckoutPendingState,
  );
  const setOnboardingUpgradeTrialFreeCredits =
    useSetOnboardingUpgradeTrialFreeCredits();

  const handleCheckoutSessionClick = () => {
    setOnboardingUpgradeTrialFreeCredits(
      billingCheckoutSession.requirePaymentMethod,
    );
    setIsOnboardingCheckoutPending(true);
    void handleCheckoutSession();
  };

  const selectTrialPeriod = (withCreditCard: boolean) => {
    if (
      isDefined(baseProductPrice) &&
      billingCheckoutSession.requirePaymentMethod !== withCreditCard
    ) {
      setBillingCheckoutSession({
        plan: planKey,
        interval: baseProductPrice.recurringInterval,
        requirePaymentMethod: withCreditCard,
      });
      setOnboardingUpgradeTrialFreeCredits(withCreditCard);
    }
  };

  const requirePaymentMethod =
    billingCheckoutSession.requirePaymentMethod || !isTrialAvailable;
  const priceDisplay = formatNumber(baseProductPrice.unitAmount / 100);
  const isYearlyInterval =
    billingCheckoutSession.interval === SubscriptionInterval.Year;
  const chargedTodayNote = isYearlyInterval
    ? t`You'll be charged $${priceDisplay} per user today, then every year.`
    : t`You'll be charged $${priceDisplay} per user today, then every month.`;
  const trialEndDate = isDefined(trialDuration)
    ? formatDate(addDays(new Date(), trialDuration), 'MMM d, yyyy')
    : undefined;
  const trialNote = isDefined(trialEndDate)
    ? isYearlyInterval
      ? t`Free until ${trialEndDate}, then $${priceDisplay} per user/year. We'll email you 7 days before, and you can cancel anytime in Settings.`
      : t`Free until ${trialEndDate}, then $${priceDisplay} per user/month. We'll email you 7 days before, and you can cancel anytime in Settings.`
    : isYearlyInterval
      ? t`Free during your trial, then $${priceDisplay} per user/year. We'll email you 7 days before it ends, and you can cancel anytime in Settings.`
      : t`Free during your trial, then $${priceDisplay} per user/month. We'll email you 7 days before it ends, and you can cancel anytime in Settings.`;
  const hasTrialDurationTag = isDefined(trialDuration);
  const hasUpgradeCreditsTag = upgradeCreditsReward > 0;

  return (
    <>
      <OnboardingStepAnimatedItem index={2}>
        <RadioGroup
          render={<StyledCards />}
          aria-label={t`Trial plan`}
          value={requirePaymentMethod}
          onValueChange={selectTrialPeriod}
        >
          <OnboardingPlanCard
            title={
              isTrialAvailable ? t`Upgraded` : t(BILLING_PLAN_LABELS[planKey])
            }
            titleSuffix={isTrialAvailable ? t`· FREE` : undefined}
            tags={
              hasTrialDurationTag || hasUpgradeCreditsTag ? (
                <>
                  {hasTrialDurationTag && (
                    <OnboardingPlanTag
                      Icon={IconCalendarEvent}
                      value={`${trialDuration}`}
                      suffix={t`days`}
                    />
                  )}
                  {hasUpgradeCreditsTag && (
                    <OnboardingPlanTag
                      Icon={IconCoins}
                      value={`+${formattedUpgradeCreditsReward}`}
                    />
                  )}
                </>
              ) : undefined
            }
            note={isTrialAvailable ? trialNote : chargedTodayNote}
            value={true}
          >
            {requirePaymentMethod &&
              (isPaymentAvailable ? (
                <PaymentElement
                  options={{
                    layout: 'tabs',
                    defaultValues: isDefined(customerEmail)
                      ? { billingDetails: { email: customerEmail } }
                      : undefined,
                    terms: { card: 'never' },
                    wallets: {
                      applePay: 'never',
                      googlePay: 'never',
                    },
                  }}
                />
              ) : (
                <InlineBanner
                  layout="compact"
                  status="error"
                >{t`Card payment is currently unavailable. Please verify your Stripe configuration or contact your workspace admin.`}</InlineBanner>
              ))}
          </OnboardingPlanCard>

          {isTrialAvailable && isDefined(withoutCreditCardTrialPeriod) && (
            <OnboardingPlanCard
              title={t`Basic`}
              titleSuffix={t`without credit card`}
              badge={t`${withoutCreditCardTrialPeriod.duration} days`}
              value={false}
            />
          )}
        </RadioGroup>
      </OnboardingStepAnimatedItem>

      <OnboardingStepAnimatedItem index={3}>
        <StyledFooter>
          {requirePaymentMethod && isPaymentAvailable ? (
            <UpgradeFreeTrialSubmitButton
              plan={planKey}
              recurringInterval={billingCheckoutSession.interval}
              creditsReward={upgradeCreditsReward}
            />
          ) : (
            <OnboardingRewardMainButton
              label={t`Continue`}
              creditsReward={requirePaymentMethod ? upgradeCreditsReward : 0}
              onClick={handleCheckoutSessionClick}
              isLoading={isCheckoutSubmitting}
              disabled={requirePaymentMethod}
            />
          )}
          <StyledLinkGroup>
            <Button variant="link" onClick={signOut}>
              <Trans>Log out</Trans>
            </Button>
            <span />
            <Button
              variant="link"
              href={calendarBookingPageId ? AppPath.BookCall : CAL_LINK}
              target={calendarBookingPageId ? '_self' : '_blank'}
              rel={calendarBookingPageId ? '' : 'noreferrer'}
            >
              <Trans>Book a Call</Trans>
            </Button>
          </StyledLinkGroup>
        </StyledFooter>
      </OnboardingStepAnimatedItem>
    </>
  );
};

export const UpgradeFreeTrial = ({ billing }: UpgradeFreeTrialProps) => {
  const { t } = useLingui();

  const { getBaseLicensedPriceByPlanKeyAndInterval } =
    useBaseLicensedPriceByPlanKeyAndInterval();

  const billingCheckoutSession = useAtomStateValue(billingCheckoutSessionState);
  const isTrialAvailable =
    useAtomStateValue(currentWorkspaceState)?.isTrialAvailable ?? false;
  const { listPlans } = usePlans();

  const planKey = getCheckoutPlanKeyOrThrow({
    plans: listPlans(),
    requestedPlanKey: billingCheckoutSession.plan,
  });

  const [verifyEmailRedirectPath, setVerifyEmailRedirectPath] = useAtomState(
    verifyEmailRedirectPathState,
  );
  if (isDefined(verifyEmailRedirectPath)) {
    setVerifyEmailRedirectPath(undefined);
  }

  const stripePromise = useStripePromise();
  const appearance = useStripeAppearance();

  const baseProductPrice = getBaseLicensedPriceByPlanKeyAndInterval(
    planKey,
    billingCheckoutSession.interval,
  );

  const withCreditCardTrialPeriod = billing.trialPeriods.find(
    (trialPeriod) => trialPeriod.isCreditCardRequired,
  );
  const trialDuration = isTrialAvailable
    ? withCreditCardTrialPeriod?.duration
    : undefined;

  return (
    <StyledOnboardingStepPage>
      <StyledOnboardingStepHeading>
        <OnboardingStepAnimatedItem index={0}>
          <StyledOnboardingStepTitle>
            {isTrialAvailable
              ? t`Upgrade your free trial`
              : t`Start your subscription`}
          </StyledOnboardingStepTitle>
        </OnboardingStepAnimatedItem>
        <OnboardingStepAnimatedItem index={1}>
          <StyledOnboardingStepSubtitle>
            <UpgradeFreeTrialSubtitle
              isTrialAvailable={isTrialAvailable}
              trialDuration={trialDuration}
            />
          </StyledOnboardingStepSubtitle>
        </OnboardingStepAnimatedItem>
      </StyledOnboardingStepHeading>

      {isDefined(stripePromise) && isDefined(baseProductPrice) ? (
        <Elements
          stripe={stripePromise}
          options={{
            mode: 'subscription',
            amount: baseProductPrice.unitAmount,
            currency: 'usd',
            paymentMethodTypes: ['card', 'link'],
            appearance,
          }}
        >
          <UpgradeFreeTrialContent
            billing={billing}
            planKey={planKey}
            isPaymentAvailable
            isTrialAvailable={isTrialAvailable}
            trialDuration={trialDuration}
          />
        </Elements>
      ) : (
        <UpgradeFreeTrialContent
          billing={billing}
          planKey={planKey}
          isPaymentAvailable={false}
          isTrialAvailable={isTrialAvailable}
          trialDuration={trialDuration}
        />
      )}
    </StyledOnboardingStepPage>
  );
};
