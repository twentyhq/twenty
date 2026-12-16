import { useRender } from '@base-ui/react/use-render';
import { clsx } from 'clsx';

import styles from '../ErrorState.module.scss';

type ErrorStateRootProps = useRender.ComponentProps<'div'>;

export const ErrorStateRoot = ({
  className,
  render,
  ref,
  ...props
}: ErrorStateRootProps) =>
  useRender({
    render,
    ref,
    props: { ...props, className: clsx(styles.root, className) },
  });
