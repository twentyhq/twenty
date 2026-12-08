import { clsx } from 'clsx';

import { Card } from '@ui/primitives/surfaces/Card/Card';
import { isRenderableSlot } from '@ui/utilities/internal/isRenderableSlot';

import styles from './ApprovalCard.module.scss';
import { type ApprovalCardProps } from './types/ApprovalCardProps';

export const ApprovalCard = ({
  title,
  icon,
  headerAction,
  contentVariant = 'boxed',
  hint,
  actions,
  className,
  children,
  ...props
}: ApprovalCardProps) => {
  const hasHeader =
    isRenderableSlot(title) ||
    isRenderableSlot(icon) ||
    isRenderableSlot(headerAction);
  const hasContent = isRenderableSlot(children);
  const hasFooter = isRenderableSlot(hint) || isRenderableSlot(actions);

  const renderContent = () => {
    return (
      <div
        className={clsx(
          styles.content,
          contentVariant === 'list' && styles.contentList,
          contentVariant === 'plain' && styles.contentPlain,
        )}
      >
        {children}
      </div>
    );
  };

  return (
    <Card.Root {...props} className={clsx(styles.root, className)} fullWidth>
      <div className={styles.layout}>
        {hasHeader && (
          <div className={styles.header}>
            {isRenderableSlot(icon) && (
              <span className={styles.icon} aria-hidden="true">
                {icon}
              </span>
            )}
            {isRenderableSlot(title) && (
              <div className={styles.title}>{title}</div>
            )}
            {isRenderableSlot(headerAction) && (
              <div className={styles.headerAction}>{headerAction}</div>
            )}
          </div>
        )}
        {hasContent && renderContent()}
        {hasFooter && (
          <div className={styles.footer}>
            {isRenderableSlot(hint) && (
              <div className={styles.hint}>{hint}</div>
            )}
            {actions}
          </div>
        )}
      </div>
    </Card.Root>
  );
};
