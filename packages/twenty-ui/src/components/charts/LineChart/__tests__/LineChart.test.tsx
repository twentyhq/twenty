import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';

import { LineChart } from '../LineChart';

runComponentConformance({
  name: 'LineChart',
  element: (
    <LineChart
      data={[{ month: 'Jan', signups: 10 }]}
      categoryKey="month"
      series={[{ key: 'signups' }]}
    />
  ),
  refInstanceOf: HTMLDivElement,
});
