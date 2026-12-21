import { LightButton } from '@ui/components/input/LightButton/LightButton';
import { mergeClassNames } from '@ui/utilities/internal/mergeClassNames';

import styles from '../FilterChip.module.scss';
import { type FilterChipOperatorProps } from '../types/FilterChipOperatorProps';

export const FilterChipOperator = ({
  className,
  ...props
}: FilterChipOperatorProps) => (
  <LightButton
    {...props}
    className={mergeClassNames(styles.operator, className)}
  />
);
