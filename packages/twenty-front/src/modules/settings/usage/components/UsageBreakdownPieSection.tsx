import { SubscriptionInfoContainer } from '@/settings/billing/components/SubscriptionInfoContainer';
import { UsagePieChart } from '@/settings/usage/components/UsagePieChart';
import { UsageSectionSkeleton } from '@/settings/usage/components/UsageSectionSkeleton';
import { useUsageAnalyticsData } from '@/settings/usage/hooks/useUsageAnalyticsData';
import { useUsageValueFormatter } from '@/settings/usage/hooks/useUsageValueFormatter';
import { getUsageOperationTypeLabel } from '@/settings/usage/utils/getUsageOperationTypeLabel';
import { Select } from '@/ui/input/components/Select';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { useChartColors } from 'twenty-ui/utilities';
import { Section } from 'twenty-ui/components/layout';
import { type UsageOperationType } from '~/generated-metadata/graphql';

type UsageBreakdownField = 'operationType' | 'application' | 'model';

type UsageBreakdownPieSectionProps = {
  title: string;
  description?: string;
  operationTypes?: UsageOperationType[];
  userWorkspaceId?: string;
  skip?: boolean;
  breakdownField: UsageBreakdownField;
  sectionId: string;
};

export const UsageBreakdownPieSection = ({
  title,
  description,
  operationTypes,
  userWorkspaceId,
  skip,
  breakdownField,
  sectionId,
}: UsageBreakdownPieSectionProps) => {
  const { t } = useLingui();
  const { formatUsageValue } = useUsageValueFormatter();

  const { analytics, isInitialLoading, period, setPeriod, periodOptions } =
    useUsageAnalyticsData({
      operationTypes,
      userWorkspaceId,
      skip,
    });

  const breakdownDataByField = {
    operationType: analytics?.usageByOperationType ?? [],
    application: analytics?.usageByApplication ?? [],
    model: analytics?.usageByModel ?? [],
  };
  const breakdownData = breakdownDataByField[breakdownField];
  const chartColors = useChartColors({ count: breakdownData.length });

  if (isInitialLoading) {
    return <UsageSectionSkeleton />;
  }

  if (!analytics || breakdownData.length === 0) {
    return null;
  }

  const total = breakdownData.reduce(
    (sum, item) => sum + item.workspaceCreditsUsed,
    0,
  );

  // Operation types are a fixed vocabulary translated here; other breakdowns name workspace data only the server resolves
  const formatLabel = ({
    key,
    label,
  }: {
    key: string;
    label?: string | null;
  }) => {
    if (breakdownField !== 'operationType') {
      return label ?? key;
    }

    const operationTypeLabel = getUsageOperationTypeLabel(key);

    return isDefined(operationTypeLabel) ? t(operationTypeLabel) : key;
  };

  const pieData = breakdownData.map((item, index) => ({
    id: formatLabel(item),
    value: item.workspaceCreditsUsed,
    color: chartColors[index].value,
  }));

  const resolvedDescription = description ?? formatUsageValue(total);

  return (
    <Section.Root>
      <Section.Header
        title={title}
        description={resolvedDescription}
        actions={
          <Select
            dropdownId={`${sectionId}-period`}
            value={period}
            options={periodOptions}
            onChange={setPeriod}
            needIconCheck
            selectSizeVariant="small"
          />
        }
      />
      <SubscriptionInfoContainer>
        <UsagePieChart data={pieData} />
      </SubscriptionInfoContainer>
    </Section.Root>
  );
};
