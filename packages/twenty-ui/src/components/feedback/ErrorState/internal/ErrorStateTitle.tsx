import { clsx } from 'clsx';

import { Heading } from '@ui/primitives/typography/Heading/Heading';
import { type HeadingProps } from '@ui/primitives/typography/Heading/types/HeadingProps';

import styles from '../ErrorState.module.scss';

type ErrorStateTitleProps = Omit<HeadingProps, 'size' | 'color'>;

export const ErrorStateTitle = ({
  className,
  ...props
}: ErrorStateTitleProps) => (
  <Heading {...props} size="xl" className={clsx(styles.title, className)} />
);
