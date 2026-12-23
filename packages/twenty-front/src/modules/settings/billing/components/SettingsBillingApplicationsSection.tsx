import { ApplicationDisplay } from '@/applications/components/ApplicationDisplay';
import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import {
  StyledSettingsBillingCard,
  StyledSettingsBillingCardHeader,
  StyledSettingsBillingCardTitle,
  StyledSettingsBillingCardTitleLabel,
} from '@/settings/billing/components/internal/SettingsBillingCard';
import { type BillingApplicationConnectedAccountOwnerWithName } from '@/settings/billing/types/BillingApplicationConnectedAccountOwnerWithName';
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
  applicationSubscriptionItems: {
    id: string;
    quantity?: number | null;
    unitAmount?: number | null;
    applicationPricePer?: ApplicationBillingPriceUnit | null;
    applicationPriceFreeQuantity?: number | null;
    applicationName?: string | null;
    applicationLogoUrl?: string | null;
    connectedAccountOwners?: BillingApplicationConnectedAccountOwnerWithName[];
  }[];
  applicationsCount: number;
  isYearlyPlan: boolean;
};

export const SettingsBillingApplicationsSection = ({
  applicationSubscriptionItems,
  applicationsCount,
  isYearlyPlan,
}: SettingsBillingApplicationsSectionProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { formatNumber } = useNumberFormat();

  if (applicationSubscriptionItems.length === 0) {
    return null;
  }

  const formatMonthlyAmount = (cents: number) =>
    `$${formatNumber(
      getMonthlyAmountFromBillingPeriodCents({ cents, isYearlyPlan }),
      { decimals: 2, minimumDecimals: 2 },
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

  const applicationsCountLabel =
    applicationsCount === 1
      ? t`${applicationsCount} paid app`
      : t`${applicationsCount} paid apps`;

  return (
    <Section.Root>
      <Section.Header
        title={t`Apps`}
        description={t`Added to your invoice at the price accepted when each app was installed`}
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
          {applicationSubscriptionItems.map((applicationSubscriptionItem) => {
            const quantity = applicationSubscriptionItem.quantity ?? 0;
            const unitAmountCents = applicationSubscriptionItem.unitAmount ?? 0;
            const freeQuantity =
              applicationSubscriptionItem.applicationPriceFreeQuantity;

            return (
              <StyledApplicationRow key={applicationSubscriptionItem.id}>
                <ApplicationDisplay
                  application={{
                    name: applicationSubscriptionItem.applicationName,
                    logoUrl: applicationSubscriptionItem.applicationLogoUrl,
                  }}
                />
                <StyledApplicationAmount>
                  {isDefined(freeQuantity) && (
                    <Text render={<span />} size="md" color="tertiary">
                      {t`First ${freeQuantity} free`}
                      {' · '}
                    </Text>
                  )}
                  <Tooltip
                    side="top"
                    delay={TooltipDelay.shortDelay}
                    positionMethod="fixed"
                    disabled={
                      !isNonEmptyArray(
                        applicationSubscriptionItem.connectedAccountOwners,
                      )
                    }
                    content={
                      <StyledTooltipRows>
                        {applicationSubscriptionItem.connectedAccountOwners?.map(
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
                      {`${formatQuantity({ quantity, applicationPricePer: applicationSubscriptionItem.applicationPricePer })} × ${formatMonthlyAmount(unitAmountCents)} · `}
                    </Text>
                  </Tooltip>
                  <Text render={<span />} size="md">
                    {formatMonthlyAmount(quantity * unitAmountCents)}
                  </Text>
                </StyledApplicationAmount>
              </StyledApplicationRow>
            );
          })}
        </StyledApplicationList>
      </StyledSettingsBillingCard>
    </Section.Root>
  );
};
