import { LightButton } from '@ui/components/input/LightButton/LightButton';
import { mergeClassNames } from '@ui/utilities/internal/mergeClassNames';

import styles from '../FilterChip.module.scss';
import { type FilterChipSegmentProps } from '../types/FilterChipSegmentProps';

export const FilterChipSegment = ({
  className,
  ...props
}: FilterChipSegmentProps) => (
  <LightButton
    {...props}
    className={mergeClassNames(styles.primary, className)}
  />
);
