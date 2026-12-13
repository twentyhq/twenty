import { clsx } from 'clsx';

import { Skeleton } from '@ui/primitives/feedback/Skeleton/Skeleton';

import { type SkeletonLineProps } from './types/SkeletonLineProps';

import styles from './SkeletonLine.module.scss';

export const SkeletonLine = ({
  count = 1,
  gap = '0',
  containerClassName,
  animated = true,
  ...lineProps
}: SkeletonLineProps) => (
  <div
    className={clsx(styles.root, containerClassName)}
    style={{ gap }}
    aria-live="polite"
    aria-busy={animated}
  >
    {Array.from({ length: count }, (_, index) => (
      <Skeleton key={index} animated={animated} {...lineProps} />
    ))}
  </div>
);
