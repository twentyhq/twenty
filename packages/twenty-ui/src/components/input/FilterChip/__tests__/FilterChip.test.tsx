import { runComponentConformance } from '@test-utilities/conformance/runComponentConformance';

import { FilterChip } from '../FilterChip';
import styles from '../FilterChip.module.scss';

runComponentConformance({
  name: 'FilterChip',
  element: <FilterChip.Root aria-label="ARR filter" />,
  refInstanceOf: HTMLDivElement,
  ownClassName: styles.chip,
});
