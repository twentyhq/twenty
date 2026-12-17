import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { ApplicationMonitoringKpiCards } from '@/settings/application-monitoring/components/ApplicationMonitoringKpiCards';
import { ApplicationMonitoringLineChart } from '@/settings/application-monitoring/components/ApplicationMonitoringLineChart';
import { ApplicationMonitoringSubscriptionPricesTable } from '@/settings/application-monitoring/components/ApplicationMonitoringSubscriptionPricesTable';
import { APPLICATION_MONITORING_CREDIT_SERIES_COLORS } from '@/settings/application-monitoring/constants/ApplicationMonitoringCreditSeriesColors';
import { type ApplicationMonitoringData } from '@/settings/application-monitoring/types/ApplicationMonitoringData';
import { buildApplicationMonitoringCreditChartData } from '@/settings/application-monitoring/utils/buildApplicationMonitoringCreditChartData';
import { getApplicationMonitoringCreditsFormatOptions } from '@/settings/application-monitoring/utils/getApplicationMonitoringCreditsFormatOptions';
import { SettingsEmptyPlaceholder } from '@/settings/components/SettingsEmptyPlaceholder';
import { getUsageOperationTypeLabel } from '@/settings/usage/utils/getUsageOperationTypeLabel';

const StyledSubscriptions = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

type ApplicationMonitoringBillingSectionProps = {
  monitoring: Pick<
    ApplicationMonitoringData,
    | 'creditsUsed'
    | 'creditUsage'
    | 'subscriptions'
    | 'bucketSizeInSeconds'
    | 'periodStart'
    | 'periodEnd'
  >;
  axisLabel: string;
  isAdminView: boolean;
};

export const ApplicationMonitoringBillingSection = ({
  monitoring,
  axisLabel,
  isAdminView,
}: ApplicationMonitoringBillingSectionProps) => {
  const { t, i18n } = useLingui();
  const { creditsUsed, creditUsage, subscriptions } = monitoring;

  const renderCredits = () => {
    if (!isDefined(creditsUsed) || !isDefined(creditUsage)) {
      return (
        <SettingsEmptyPlaceholder>{t`Credits used could not be loaded. Refresh to try again.`}</SettingsEmptyPlaceholder>
      );
    }

    if (creditUsage.length === 0) {
      return (
        <SettingsEmptyPlaceholder>{t`No credits used in this period`}</SettingsEmptyPlaceholder>
      );
    }

    const creditChartData = buildApplicationMonitoringCreditChartData({
      ...monitoring,
      creditUsage,
    });

    return (
      <ApplicationMonitoringLineChart
        data={creditChartData.data}
        series={creditChartData.series.map(
          ({ key, operationType, operationLabel }, index) => {
            const operationTypeLabel =
              getUsageOperationTypeLabel(operationType);

            return {
              key,
              label:
                operationLabel ??
                (isDefined(operationTypeLabel)
                  ? i18n._(operationTypeLabel)
                  : operationType),
              color:
                APPLICATION_MONITORING_CREDIT_SERIES_COLORS[
                  index % APPLICATION_MONITORING_CREDIT_SERIES_COLORS.length
                ],
            };
          },
        )}
        axisLabel={axisLabel}
        getTotalFormatOptions={getApplicationMonitoringCreditsFormatOptions}
      />
    );
  };

  const getCreditsDescription = () => {
    if (!isDefined(creditsUsed)) {
      return undefined;
    }

    const creditsUsedLabel = i18n.number(
      creditsUsed,
      getApplicationMonitoringCreditsFormatOptions(creditsUsed),
    );

    return isAdminView
      ? t`${creditsUsedLabel} credits by operation type in this period`
      : t`${creditsUsedLabel} credits by operation type, across every install in this period`;
  };

  const creditsSection = (
    <Section.Root>
      <Section.Header
        title={t`Credits used`}
        description={getCreditsDescription()}
      />
      {renderCredits()}
    </Section.Root>
  );

  if (!isDefined(subscriptions)) {
    return creditsSection;
  }

  const monthlyRecurringRevenue = i18n.number(
    subscriptions.monthlyRecurringRevenueCents / 100,
    { style: 'currency', currency: doNotTranslate('USD') },
  );

  return (
    <>
      <Section.Root>
        <Section.Header
          title={t`Subscriptions`}
          description={t`Active and trialing subscriptions today, whatever the selected period`}
        />
        <StyledSubscriptions>
          <ApplicationMonitoringKpiCards
            kpis={[
              {
                label: t`Active subscriptions`,
                value: i18n.number(subscriptions.activeSubscriptionCount),
                description: t`Workspaces paying for at least one price of this app today`,
                isAlert: false,
              },
              {
                label: t`Trialing`,
                value: i18n.number(subscriptions.trialingSubscriptionCount),
                description: t`Workspaces in trial, not billed yet`,
                isAlert: false,
              },
              {
                label: t`Monthly recurring revenue`,
                value: monthlyRecurringRevenue,
                description: t`Quantity × unit price of active subscriptions, trials excluded, yearly prices spread over 12 months`,
                isAlert: false,
              },
            ]}
          />
          <ApplicationMonitoringSubscriptionPricesTable
            prices={subscriptions.prices}
          />
        </StyledSubscriptions>
      </Section.Root>
      {creditsSection}
    </>
  );
};
