import { IconChevronDown } from '@ui/icon/components/TablerIcons';
import { type IconComponentProps } from '@ui/icon/types/IconComponent';
import { clsx } from 'clsx';

import styles from './ExpansionChevron.module.scss';

type ExpansionChevronProps = Pick<
  IconComponentProps,
  'size' | 'stroke' | 'color' | 'className'
> & {
  isExpanded: boolean;
  variant?: 'disclosure' | 'toggle';
};

export const ExpansionChevron = ({
  isExpanded,
  variant = 'toggle',
  className,
  ...iconProps
}: ExpansionChevronProps) => (
  <IconChevronDown
    {...iconProps}
    aria-hidden
    className={clsx(styles.chevron, className)}
    data-variant={variant}
    data-expanded={isExpanded || undefined}
  />
);
