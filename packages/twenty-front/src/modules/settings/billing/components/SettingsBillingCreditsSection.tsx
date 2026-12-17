import { NavigationButton } from '@/ui/input/components/NavigationButton';

import { type CurrentWorkspace } from '@/auth/states/currentWorkspaceState';
import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { CreditOneTimeTopUpButton } from '@/settings/billing/components/internal/CreditOneTimeTopUpButton';
import { ResourceCreditPriceSelector } from '@/settings/billing/components/internal/ResourceCreditPriceSelector';
import {
  StyledSettingsBillingCard,
  StyledSettingsBillingCardHeader,
} from '@/settings/billing/components/internal/SettingsBillingCard';
import { BILLING_MODAL_IDS } from '@/settings/billing/constants/BillingModalIds';
import { useBillingWording } from '@/settings/billing/hooks/useBillingWording';
import { useCanBuyCreditOneTimeTopUp } from '@/settings/billing/hooks/useCanBuyCreditOneTimeTopUp';
import { useCurrentBillingFlags } from '@/settings/billing/hooks/useCurrentBillingFlags';
import { useCurrentResourceCredit } from '@/settings/billing/hooks/useCurrentResourceCredit';
import { useGetResourceCreditUsage } from '@/settings/billing/hooks/useGetResourceCreditUsage';
import { useSplitPhaseItemsInPrices } from '@/settings/billing/hooks/useSplitPhaseItemsInPrices';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { getDocumentationUrl } from '@/support/utils/getDocumentationUrl';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { isSubscriptionPaymentOverdue } from '@/settings/billing/utils/isSubscriptionPaymentOverdue';
import { useSubscriptionStatus } from '@/workspace/hooks/useSubscriptionStatus';
import { styled } from '@linaria/react';
import { DOCUMENTATION_PATHS } from 'twenty-shared/constants';
import { SettingsPath } from 'twenty-shared/types';
import { getSettingsPath, isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import {
  IconChartBar,
  IconCoins,
  IconExternalLink,
  IconInfoCircle,
} from 'twenty-ui/icon';
import { ProgressBar } from 'twenty-ui/primitives/feedback';
import { Button } from 'twenty-ui/primitives/input';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import {
  PermissionFlagType,
  SubscriptionStatus,
} from '~/generated-metadata/graphql';
import { openUrlInNewTab } from '~/utils/openUrlInNewTab';
import { useLingui } from '@lingui/react/macro';

const StyledSettingsBillingCardBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
  padding: ${themeCssVariables.spacing[3]};
`;

const StyledCreditsHeading = styled.div`
  align-items: baseline;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledCreditsHeadingTrigger = styled(StyledCreditsHeading)`
  align-items: center;
`;

const StyledCreditsHeadingLeft = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
`;

const StyledCreditsAmount = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  white-space: nowrap;
`;

const StyledCreditsInterval = styled.span`
  color: ${themeCssVariables.font.color.light};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.regular};
  white-space: nowrap;
`;

const StyledCreditsFooter = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
  flex-wrap: wrap;
  font-size: ${themeCssVariables.font.size.sm};
  gap: ${themeCssVariables.spacing[2]};
  justify-content: flex-end;
`;

const StyledCreditsCardBody = styled(StyledSettingsBillingCardBody)`
  padding: ${themeCssVariables.spacing[4]} ${themeCssVariables.spacing[3]}
    ${themeCssVariables.spacing[3]};
`;

const StyledRolloverText = styled.div`
  align-items: center;
  display: flex;
  flex: 1 1 280px;
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
`;

const StyledCreditsTooltipRows = styled.div`
  display: flex;
  flex-direction: column;
`;

const StyledUsageMetrics = styled.div`
  align-items: center;
  display: flex;
  flex: 0 0 auto;
  gap: ${themeCssVariables.spacing[2]};
  white-space: nowrap;
`;

const StyledMetricValue = styled.span`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledCreditUsageFooterActions = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[3]};
  margin-top: ${themeCssVariables.spacing[3]};
`;

export const SettingsBillingCreditsSection = ({
  currentBillingSubscription,
  onManageBilling,
  isManageBillingDisabled,
  onUpdatePayment,
  isUpdatePaymentDisabled,
}: {
  currentBillingSubscription: NonNullable<
    CurrentWorkspace['currentBillingSubscription']
  >;
  onManageBilling: () => void;
  isManageBillingDisabled: boolean;
  onUpdatePayment: () => void;
  isUpdatePaymentDisabled: boolean;
}) => {
  const { t } = useLingui();
  const theme = useTheme();
  const subscriptionStatus = useSubscriptionStatus();
  const { openDialog } = useDialog();
  const { formatNumber } = useNumberFormat();

  const { isMonthlyPlan } = useCurrentBillingFlags();
  const { splitedPhaseItemsInPrices } = useSplitPhaseItemsInPrices();
  const nextResourceCreditPrice =
    splitedPhaseItemsInPrices.nextResourceCreditPrice;

  const isCancellationScheduled =
    currentBillingSubscription.status !== SubscriptionStatus.Canceled &&
    isDefined(currentBillingSubscription.cancelAt);

  const {
    currentResourceCreditBillingPrice,
    getResourceCreditPricesByInterval,
  } = useCurrentResourceCredit();

  const { getIntervalLabel } = useBillingWording();

  const isTrialing = subscriptionStatus === SubscriptionStatus.Trialing;
  const shouldUpdatePayment = isSubscriptionPaymentOverdue(subscriptionStatus);
  const hasPermissionToEndTrialPeriod = useHasPermissionFlag(
    PermissionFlagType.BILLING,
  );
  const hasPermissionToViewUsage = useHasPermissionFlag(
    PermissionFlagType.WORKSPACE,
  );
  const canBuyCreditOneTimeTopUp = useCanBuyCreditOneTimeTopUp();

  const { getResourceCreditUsage } = useGetResourceCreditUsage();

  const {
    workspaceCreditsUsed,
    workspaceCreditsGranted,
    workspaceCreditsTotalGranted,
    workspaceCreditsExtraGranted,
    workspaceCreditsGrantedForSeats,
  } = getResourceCreditUsage();

  const intervalLabel = getIntervalLabel(isMonthlyPlan);
  const packageCredits = currentResourceCreditBillingPrice?.creditAmount;
  const nextCreditsByPeriod = nextResourceCreditPrice?.creditAmount;
  const hasSeatCredits = workspaceCreditsGrantedForSeats > 0;
  const displayedPackageCredits =
    packageCredits ?? workspaceCreditsGranted - workspaceCreditsGrantedForSeats;
  const displayedGrantedCredits =
    displayedPackageCredits + workspaceCreditsGrantedForSeats;
  const canCancelCreditPackSwitch =
    !isCancellationScheduled &&
    !shouldUpdatePayment &&
    isDefined(nextResourceCreditPrice) &&
    packageCredits !== nextCreditsByPeriod;

  const remainingCreditsPercentage =
    workspaceCreditsTotalGranted > 0
      ? ((workspaceCreditsTotalGranted - workspaceCreditsUsed) /
          workspaceCreditsTotalGranted) *
        100
      : 0;
  const clampedRemainingCreditsPercentage = Math.min(
    100,
    Math.max(0, remainingCreditsPercentage),
  );

  const hasExtraCredits = workspaceCreditsExtraGranted > 0;

  const workspaceCreditsUsedDisplay = formatNumber(workspaceCreditsUsed, {
    decimals: 2,
  });
  const grantedCreditsDisplay = formatNumber(displayedGrantedCredits, {
    decimals: 2,
  });
  const workspaceCreditsTotalGrantedDisplay = formatNumber(
    workspaceCreditsTotalGranted,
    {
      decimals: 2,
    },
  );
  const extraCreditsDisplay = formatNumber(workspaceCreditsExtraGranted, {
    decimals: 2,
  });
  const rolloverCapDisplay = formatNumber(displayedPackageCredits * 2, {
    decimals: 2,
  });
  const seatCreditsDisplay = formatNumber(workspaceCreditsGrantedForSeats, {
    decimals: 2,
  });
  const packageCreditsDisplay = formatNumber(displayedPackageCredits, {
    decimals: 2,
  });
  const seatCreditsLabel = isMonthlyPlan
    ? t`${seatCreditsDisplay} from seats, reset each month`
    : t`${seatCreditsDisplay} from seats, reset each year`;
  const remainingCreditsPercentageDisplay = formatNumber(
    clampedRemainingCreditsPercentage,
    { decimals: 0 },
  );

  const resourceCreditPrices = getResourceCreditPricesByInterval(
    currentBillingSubscription.interval,
  );
  const creditsDocumentationUrl = getDocumentationUrl({
    path: DOCUMENTATION_PATHS.USER_GUIDE_BILLING_CAPABILITIES_CREDITS,
  });

  return (
    <Section.Root>
      <Section.Header
        title={t`Credits`}
        description={t`Credits are used by workflows, AI chats, agents, and approved apps`}
      />
      <StyledSettingsBillingCard>
        <StyledSettingsBillingCardHeader>
          <StyledCreditsHeadingLeft>
            <IconCoins
              size={theme.icon.size.md}
              color={themeCssVariables.color.green9}
            />
            <Tooltip
              content={t`Where your credits come from`}
              description={
                <StyledCreditsTooltipRows>
                  <span>{seatCreditsLabel}</span>
                  {displayedPackageCredits > 0 && (
                    <span>
                      {t`${packageCreditsDisplay} from your credit pack, roll over`}
                    </span>
                  )}
                </StyledCreditsTooltipRows>
              }
              side="top"
              delay={TooltipDelay.shortDelay}
              positionMethod="fixed"
              disabled={!hasSeatCredits}
            >
              <StyledCreditsHeadingTrigger>
                <StyledCreditsHeading>
                  <StyledCreditsAmount>
                    {t`${grantedCreditsDisplay} credits`}
                  </StyledCreditsAmount>
                  <StyledCreditsInterval>
                    {isTrialing
                      ? t`/${intervalLabel} after trial`
                      : t`/${intervalLabel}`}
                  </StyledCreditsInterval>
                </StyledCreditsHeading>
                {hasSeatCredits && (
                  <IconInfoCircle
                    size={theme.icon.size.sm}
                    color={themeCssVariables.font.color.light}
                  />
                )}
              </StyledCreditsHeadingTrigger>
            </Tooltip>
          </StyledCreditsHeadingLeft>
          <ResourceCreditPriceSelector
            resourceCreditPrices={resourceCreditPrices}
            isTrialing={isTrialing}
            shouldRedirectToManageBilling={isCancellationScheduled}
            shouldRedirectToUpdatePayment={shouldUpdatePayment}
            canEndTrialPeriod={hasPermissionToEndTrialPeriod}
            onManageBilling={onManageBilling}
            isManageBillingDisabled={isManageBillingDisabled}
            onUpdatePayment={onUpdatePayment}
            isUpdatePaymentDisabled={isUpdatePaymentDisabled}
            canCancelCreditPackSwitch={canCancelCreditPackSwitch}
            onCancelCreditPackSwitch={() =>
              openDialog(BILLING_MODAL_IDS.cancelSwitchMeteredPrice)
            }
          />
        </StyledSettingsBillingCardHeader>
        <StyledCreditsCardBody>
          <ProgressBar
            value={clampedRemainingCreditsPercentage}
            aria-label={t`Remaining credits`}
            backgroundColor={themeCssVariables.background.tertiary}
            barColor={themeCssVariables.color.green9}
            withBorderRadius
          />
          <StyledCreditsFooter>
            {isTrialing ? (
              <StyledRolloverText>
                <StyledMetricValue>
                  {workspaceCreditsTotalGrantedDisplay}
                </StyledMetricValue>
                {t`credits available during the trial period`}
              </StyledRolloverText>
            ) : hasExtraCredits ? (
              <StyledRolloverText>
                <StyledMetricValue>
                  {workspaceCreditsTotalGrantedDisplay}
                </StyledMetricValue>
                {t`credits available (including ${extraCreditsDisplay} on top of your plan)`}
              </StyledRolloverText>
            ) : (
              <StyledRolloverText>
                <IconInfoCircle size={theme.icon.size.sm} />
                {hasSeatCredits
                  ? t`Unused credits from your credit pack roll over, up to 2× the pack (max ${rolloverCapDisplay}).`
                  : t`Unused credits roll over, up to 2× your plan's credits (max ${rolloverCapDisplay}).`}
              </StyledRolloverText>
            )}
            <StyledUsageMetrics>
              <span>
                <StyledMetricValue>
                  {workspaceCreditsUsedDisplay}
                </StyledMetricValue>{' '}
                {t`credits used`}
              </span>
              <span>·</span>
              <span>
                <StyledMetricValue>
                  {remainingCreditsPercentageDisplay}
                </StyledMetricValue>{' '}
                {t`% left`}
              </span>
            </StyledUsageMetrics>
          </StyledCreditsFooter>
        </StyledCreditsCardBody>
      </StyledSettingsBillingCard>
      <StyledCreditUsageFooterActions>
        {canBuyCreditOneTimeTopUp && <CreditOneTimeTopUpButton />}
        {hasPermissionToViewUsage && (
          <NavigationButton
            to={getSettingsPath(SettingsPath.Usage)}
            startIcon={<IconChartBar />}
            size="sm"
            variant="outline"
          >{t`View usage`}</NavigationButton>
        )}
        <Button
          startIcon={<IconExternalLink />}
          size="sm"
          onClick={() => openUrlInNewTab(creditsDocumentationUrl)}
          variant="outline"
        >{t`How credits work`}</Button>
      </StyledCreditUsageFooterActions>
    </Section.Root>
  );
};
