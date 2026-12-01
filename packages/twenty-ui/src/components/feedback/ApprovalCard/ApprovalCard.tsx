import { useRender } from '@base-ui/react/use-render';
import { clsx } from 'clsx';

import { isRenderableSlot } from '@ui/utilities/internal/isRenderableSlot';

import styles from './ApprovalCard.module.scss';
import { type ApprovalCardProps } from './types/ApprovalCardProps';

export const ApprovalCard = ({
  title,
  titleEndElement,
  icon,
  hint,
  actions,
  isContentBoxed = true,
  className,
  children,
  render,
  ref,
  ...props
}: ApprovalCardProps) =>
  useRender({
    render,
    ref,
    props: {
      ...props,
      className: clsx(styles.root, className),
      children: (
        <>
          <div className={styles.header}>
            {isRenderableSlot(icon) && (
              <span className={styles.icon} aria-hidden="true">
                {icon}
              </span>
            )}
            <span className={styles.titleContent}>
              <span className={styles.title}>{title}</span>
              {titleEndElement}
            </span>
          </div>
          <div
            className={clsx(
              styles.content,
              !isContentBoxed && styles.contentPlain,
            )}
          >
            {children}
          </div>
          <div className={styles.footer}>
            {isRenderableSlot(hint) && (
              <span className={styles.hint}>{hint}</span>
            )}
            {actions}
          </div>
        </>
      ),
    },
  });
