import { IconChevronDown } from '@ui/icon/components/TablerIcons';
import { type IconComponentProps } from '@ui/icon/types/IconComponent';
import { clsx } from 'clsx';

import styles from './AnimatedChevron.module.scss';

type AnimatedChevronProps = Pick<
  IconComponentProps,
  'size' | 'stroke' | 'color' | 'className'
> & {
  isExpanded: boolean;
  variant?: 'disclosure' | 'toggle';
};

export const AnimatedChevron = ({
  isExpanded,
  variant = 'toggle',
  className,
  ...iconProps
}: AnimatedChevronProps) => (
  <IconChevronDown
    {...iconProps}
    aria-hidden
    className={clsx(styles.chevron, className)}
    data-variant={variant}
    data-expanded={isExpanded || undefined}
  />
);
