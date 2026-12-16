import { useLingui } from '@lingui/react/macro';

import { ApplicationMonitoringKpiCards } from '@/settings/application-monitoring/components/ApplicationMonitoringKpiCards';
import { type ApplicationMonitoringData } from '@/settings/application-monitoring/types/ApplicationMonitoringData';
import { type ApplicationMonitoringKpi } from '@/settings/application-monitoring/types/ApplicationMonitoringKpi';

type ApplicationMonitoringKpisProps = {
  monitoring: Pick<
    ApplicationMonitoringData,
    | 'runCount'
    | 'failedRunCount'
    | 'lifecycleFailureCount'
    | 'rateLimitEventCount'
  >;
};

export const ApplicationMonitoringKpis = ({
  monitoring,
}: ApplicationMonitoringKpisProps) => {
  const { t, i18n } = useLingui();

  const failedRunShare =
    monitoring.runCount > 0
      ? monitoring.failedRunCount / monitoring.runCount
      : 0;
  const formattedRunCount = i18n.number(monitoring.runCount);
  const formattedFailedRunCount = i18n.number(monitoring.failedRunCount);

  const kpis: ApplicationMonitoringKpi[] = [
    {
      label: t`Function runs`,
      value: formattedRunCount,
      description: t`Logic function runs across every install in this period`,
      isAlert: false,
    },
    {
      label: t`Failed runs`,
      value: i18n.number(failedRunShare, {
        style: 'percent',
        maximumFractionDigits: 1,
      }),
      description: t`${formattedFailedRunCount} of ${formattedRunCount} runs failed`,
      isAlert: monitoring.failedRunCount > 0,
    },
    {
      label: t`Lifecycle failures`,
      value: i18n.number(monitoring.lifecycleFailureCount),
      description: t`Failed installs, upgrades and uninstalls`,
      isAlert: monitoring.lifecycleFailureCount > 0,
    },
    {
      label: t`Rate limited`,
      value: i18n.number(monitoring.rateLimitEventCount),
      description: t`API requests rejected and trigger jobs skipped because the app hit a rate limit`,
      isAlert: false,
    },
  ];

  return <ApplicationMonitoringKpiCards kpis={kpis} />;
};
