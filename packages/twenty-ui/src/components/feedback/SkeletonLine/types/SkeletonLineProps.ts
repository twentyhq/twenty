import { type SkeletonProps } from '@ui/primitives/feedback/Skeleton/types/SkeletonProps';

export type SkeletonLineProps = Pick<
  SkeletonProps,
  | 'width'
  | 'height'
  | 'className'
  | 'style'
  | 'baseColor'
  | 'highlightColor'
  | 'borderRadius'
  | 'animated'
  | 'render'
  | 'ref'
> & {
  count?: number;
  gap?: string;
  containerClassName?: string;
};
