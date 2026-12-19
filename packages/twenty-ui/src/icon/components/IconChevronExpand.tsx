import { IconChevronDown } from '@ui/icon/components/TablerIcons';
import { type IconComponentProps } from '@ui/icon/types/IconComponent';
import { clsx } from 'clsx';

import styles from './IconChevronExpand.module.scss';

type IconChevronExpandProps = Pick<
  IconComponentProps,
  'size' | 'stroke' | 'color' | 'className'
> & {
  isExpanded: boolean;
  // disclosure: points to the inline end, turns down when open. toggle: points down, turns up
  variant?: 'disclosure' | 'toggle';
};

export const IconChevronExpand = ({
  isExpanded,
  variant = 'toggle',
  className,
  ...iconProps
}: IconChevronExpandProps) => (
  <IconChevronDown
    {...iconProps}
    aria-hidden
    className={clsx(styles.chevron, className)}
    data-variant={variant}
    data-expanded={isExpanded || undefined}
  />
);
