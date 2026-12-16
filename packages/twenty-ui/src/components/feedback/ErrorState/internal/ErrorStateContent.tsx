import { useRender } from '@base-ui/react/use-render';
import { clsx } from 'clsx';

import styles from '../ErrorState.module.scss';

type ErrorStateContentProps = useRender.ComponentProps<'div'>;

export const ErrorStateContent = ({
  className,
  render,
  ref,
  ...props
}: ErrorStateContentProps) =>
  useRender({
    render,
    ref,
    props: { ...props, className: clsx(styles.content, className) },
  });
