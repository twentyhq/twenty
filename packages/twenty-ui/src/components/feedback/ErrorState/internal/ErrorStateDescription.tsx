import { clsx } from 'clsx';

import { Text } from '@ui/primitives/typography/Text/Text';
import { type TextProps } from '@ui/primitives/typography/Text/types/TextProps';

import styles from '../ErrorState.module.scss';

type ErrorStateDescriptionProps = Omit<
  TextProps,
  'color' | 'size' | 'weight' | 'truncate' | 'lineClamp'
>;

export const ErrorStateDescription = ({
  className,
  ...props
}: ErrorStateDescriptionProps) => (
  <Text
    {...props}
    size="xs"
    weight="regular"
    color="tertiary"
    className={clsx(styles.description, className)}
  />
);
