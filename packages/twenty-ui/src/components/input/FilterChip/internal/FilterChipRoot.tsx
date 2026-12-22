import { clsx } from 'clsx';

import { ButtonGroup } from '@ui/primitives/input/ButtonGroup/ButtonGroup';

import styles from '../FilterChip.module.scss';
import { type FilterChipRootProps } from '../types/FilterChipRootProps';

export const FilterChipRoot = ({
  color = 'neutral',
  className,
  ...props
}: FilterChipRootProps) => (
  <ButtonGroup
    {...props}
    variant="ghost"
    color={color}
    data-color={color}
    size="sm"
    className={clsx(styles.chip, className)}
  />
);
