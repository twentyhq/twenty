import { useGraphWidgetChartLabels } from '@/page-layout/widgets/graph/hooks/useGraphWidgetChartLabels';
import { useUsageValueFormatter } from '@/settings/usage/hooks/useUsageValueFormatter';
import { styled } from '@linaria/react';
import { PieChart, type PieChartDatum } from 'twenty-ui/components/charts';

type UsagePieChartProps = {
  data: PieChartDatum[];
};

const StyledContainer = styled.div`
  height: 220px;
  width: 100%;
`;

export const UsagePieChart = ({ data }: UsagePieChartProps) => {
  const { formatUsageValue } = useUsageValueFormatter();
  const { emptyLabel, clickHintLabel, previousLabel, nextLabel } =
    useGraphWidgetChartLabels();

  return (
    <StyledContainer>
      <PieChart
        data={data}
        formatValue={(value) => formatUsageValue(value)}
        emptyLabel={emptyLabel}
        clickHintLabel={clickHintLabel}
        previousLabel={previousLabel}
        nextLabel={nextLabel}
      />
    </StyledContainer>
  );
};
