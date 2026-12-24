import { ApplicationDisplay } from '@/applications/components/ApplicationDisplay';
import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import {
  StyledSettingsBillingCard,
  StyledSettingsBillingCardHeader,
  StyledSettingsBillingCardTitle,
  StyledSettingsBillingCardTitleLabel,
} from '@/settings/billing/components/internal/SettingsBillingCard';
import { type BillingApplicationRow } from '@/settings/billing/types/BillingApplicationRow';
import { getMonthlyAmountFromBillingPeriodCents } from '@/settings/billing/utils/getMonthlyAmountFromBillingPeriodCents';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  assertUnreachable,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { IconApps } from 'twenty-ui/icon';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import {
  OverflowingTextWithTooltip,
  Text,
} from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { ApplicationBillingPriceUnit } from '~/generated-metadata/graphql';

const StyledApplicationList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  padding: ${themeCssVariables.spacing[3]};
`;

const StyledApplicationRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: space-between;
  min-height: ${themeCssVariables.spacing[6]};
`;

const StyledApplicationAmount = styled.div`
  white-space: nowrap;
`;

const StyledTooltipRows = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledTooltipRow = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[4]};
  justify-content: space-between;
  min-width: 0;
`;

const StyledTooltipOwnerName = styled.div`
  min-width: 0;
`;

const StyledTooltipOwnerCount = styled.span`
  flex-shrink: 0;
  white-space: nowrap;
`;

type SettingsBillingApplicationsSectionProps = {
  applicationRows: BillingApplicationRow[];
  isYearlyPlan: boolean;
};

export const SettingsBillingApplicationsSection = ({
  applicationRows,
  isYearlyPlan,
}: SettingsBillingApplicationsSectionProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { formatNumber } = useNumberFormat();

  if (!isNonEmptyArray(applicationRows)) {
    return null;
  }

  const formatMonthlyAmount = (cents: number) =>
    `$${formatNumber(
      getMonthlyAmountFromBillingPeriodCents({ cents, isYearlyPlan }),
      { decimals: 2 },
    )}`;

  const formatQuantity = ({
    quantity,
    applicationPricePer,
  }: {
    quantity: number;
    applicationPricePer?: ApplicationBillingPriceUnit | null;
  }) => {
    if (!isDefined(applicationPricePer)) {
      return `${quantity}`;
    }

    switch (applicationPricePer) {
      case ApplicationBillingPriceUnit.WORKSPACE_MEMBER:
        return quantity === 1 ? t`${quantity} member` : t`${quantity} members`;
      case ApplicationBillingPriceUnit.CONNECTED_ACCOUNT:
        return quantity === 1
          ? t`${quantity} account`
          : t`${quantity} accounts`;
      default:
        return assertUnreachable(applicationPricePer);
    }
  };

  const formatUsage = ({
    applicationPricePer,
    billedQuantity,
    freeQuantity,
    includedInPlanQuantity,
    unitAmount,
  }: Pick<
    BillingApplicationRow,
    | 'applicationPricePer'
    | 'billedQuantity'
    | 'freeQuantity'
    | 'includedInPlanQuantity'
    | 'unitAmount'
  >) => {
    const totalQuantity =
      billedQuantity + freeQuantity + includedInPlanQuantity;
    const totalLabel = formatQuantity({
      quantity: totalQuantity,
      applicationPricePer,
    });

    if (totalQuantity === billedQuantity && unitAmount > 0) {
      return `${totalLabel} × ${formatMonthlyAmount(unitAmount)}`;
    }

    if (!isDefined(applicationPricePer)) {
      return t`Included in your plan`;
    }

    if (totalQuantity === includedInPlanQuantity) {
      return t`${totalLabel}, included in your plan`;
    }

    const usageLabel = [
      totalLabel,
      freeQuantity > 0 ? t`${freeQuantity} free` : undefined,
      includedInPlanQuantity > 0
        ? t`${includedInPlanQuantity} included in your plan`
        : undefined,
    ]
      .filter(isDefined)
      .join(', ');

    return billedQuantity > 0
      ? `${usageLabel} · ${billedQuantity} × ${formatMonthlyAmount(unitAmount)}`
      : usageLabel;
  };

  const applicationsCount = new Set(
    applicationRows.map(({ applicationName }) => applicationName),
  ).size;

  const applicationsCountLabel =
    applicationsCount === 1
      ? t`${applicationsCount} paid app`
      : t`${applicationsCount} paid apps`;

  return (
    <Section.Root>
      <Section.Header
        title={t`Apps`}
        description={t`Paid apps installed in this workspace. Prices are added to your invoice`}
      />
      <StyledSettingsBillingCard>
        <StyledSettingsBillingCardHeader>
          <StyledSettingsBillingCardTitle>
            <IconApps
              size={theme.icon.size.md}
              color={themeCssVariables.font.color.tertiary}
            />
            <StyledSettingsBillingCardTitleLabel>
              {applicationsCountLabel}
            </StyledSettingsBillingCardTitleLabel>
          </StyledSettingsBillingCardTitle>
          <Text size="md" color="tertiary">{t`Per month`}</Text>
        </StyledSettingsBillingCardHeader>
        <StyledApplicationList>
          {applicationRows.map((applicationRow) => (
            <StyledApplicationRow key={applicationRow.id}>
              <ApplicationDisplay
                application={{
                  id: applicationRow.applicationId,
                  name: applicationRow.applicationName,
                  logoUrl: applicationRow.applicationLogoUrl,
                }}
              />
              <StyledApplicationAmount>
                <Tooltip
                  side="top"
                  delay={TooltipDelay.shortDelay}
                  positionMethod="fixed"
                  disabled={
                    !isNonEmptyArray(applicationRow.connectedAccountOwners)
                  }
                  content={
                    <StyledTooltipRows>
                      {applicationRow.connectedAccountOwners?.map(
                        (connectedAccountOwner) => (
                          <StyledTooltipRow
                            key={connectedAccountOwner.userWorkspaceId}
                          >
                            <StyledTooltipOwnerName>
                              <OverflowingTextWithTooltip
                                text={connectedAccountOwner.name}
                              />
                            </StyledTooltipOwnerName>
                            <StyledTooltipOwnerCount>
                              {formatQuantity({
                                quantity:
                                  connectedAccountOwner.connectedAccountCount,
                                applicationPricePer:
                                  ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
                              })}
                            </StyledTooltipOwnerCount>
                          </StyledTooltipRow>
                        ),
                      )}
                    </StyledTooltipRows>
                  }
                >
                  <Text render={<span />} size="md" color="tertiary">
                    {`${formatUsage(applicationRow)} · `}
                  </Text>
                </Tooltip>
                <Text render={<span />} size="md">
                  {formatMonthlyAmount(
                    applicationRow.billedQuantity * applicationRow.unitAmount,
                  )}
                </Text>
              </StyledApplicationAmount>
            </StyledApplicationRow>
          ))}
        </StyledApplicationList>
      </StyledSettingsBillingCard>
    </Section.Root>
  );
};
