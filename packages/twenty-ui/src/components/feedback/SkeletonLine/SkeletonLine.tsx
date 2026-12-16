import { Skeleton } from '@ui/primitives/feedback/Skeleton/Skeleton';
import { SKELETON_HEIGHT_SIZES } from '@ui/primitives/feedback/Skeleton/constants/SKELETON_HEIGHT_SIZES';

import { type SkeletonLineProps } from './types/SkeletonLineProps';

import styles from './SkeletonLine.module.scss';

export const SkeletonLine = ({ isAnimated = true }: SkeletonLineProps) => (
  <div className={styles.root} aria-live="polite" aria-busy>
    <Skeleton
      width="min(40%, 160px)"
      height={SKELETON_HEIGHT_SIZES.s}
      animated={isAnimated}
    />
  </div>
);
