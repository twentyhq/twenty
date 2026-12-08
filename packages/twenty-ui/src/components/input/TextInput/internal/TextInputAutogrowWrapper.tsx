import { clsx } from 'clsx';
import { type ReactNode } from 'react';

import { type TextInputSize } from '../types/TextInputSize';
import styles from './TextInputAutogrowWrapper.module.scss';

type TextInputAutogrowWrapperProps = {
  children: ReactNode;
  node?: ReactNode;
  sizeVariant?: TextInputSize;
};

export const TextInputAutogrowWrapper = ({
  children,
  node = children,
  sizeVariant = 'lg',
}: TextInputAutogrowWrapperProps) => (
  <div className={clsx(styles.container, styles[sizeVariant])}>
    <span className={styles.nodeWrapper}>{node}</span>
    <div className={styles.childWrapper}>{children}</div>
  </div>
);
