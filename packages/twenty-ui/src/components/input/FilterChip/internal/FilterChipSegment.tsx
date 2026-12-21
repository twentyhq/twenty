import { LightButton } from '@ui/components/input/LightButton/LightButton';
import { mergeClassNames } from '@ui/utilities/internal/mergeClassNames';

import styles from '../FilterChip.module.scss';
import { type FilterChipPropertyProps } from '../types/FilterChipPropertyProps';
import { type FilterChipValueProps } from '../types/FilterChipValueProps';

export const FilterChipSegment = ({
  className,
  ...props
}: FilterChipPropertyProps | FilterChipValueProps) => (
  <LightButton
    {...props}
    className={mergeClassNames(styles.primary, className)}
  />
);
