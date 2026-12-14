import { clsx } from 'clsx';
import { type CSSProperties } from 'react';

import { Card } from '@ui/primitives/surfaces/Card/Card';
import { isRenderableSlot } from '@ui/utilities/internal/isRenderableSlot';
import { isDefined } from '@ui/utilities/utils/isDefined';

import styles from './ApprovalCard.module.scss';
import { type ApprovalCardProps } from './types/ApprovalCardProps';

const observeContentOverflow = (content: HTMLDivElement | null) => {
  if (!isDefined(content) || !isDefined(globalThis.ResizeObserver)) {
    return;
  }

  const observer = new ResizeObserver(() => {
    if (content.scrollHeight > content.clientHeight) {
      content.tabIndex = 0;
    } else {
      content.removeAttribute('tabindex');
    }
  });

  observer.observe(content);

  return () => observer.disconnect();
};

const ApprovalCardComponent = ({
  title,
  icon,
  contentVariant = 'boxed',
  hint,
  actions,
  className,
  children,
  ...props
}: ApprovalCardProps) => {
  const hasHeader = isRenderableSlot(title) || isRenderableSlot(icon);
  const hasContent = isRenderableSlot(children);
  const hasFooter = isRenderableSlot(hint) || isRenderableSlot(actions);

  const renderContent = () => {
    return (
      <div
        ref={observeContentOverflow}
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

// A stack sets the limit once, above all mounted card drafts.
const getScrollStyle = (
  maxHeight: string,
): CSSProperties & {
  '--approval-card-max-height': string;
  '--approval-card-content-overflow': 'auto';
} => ({
  '--approval-card-max-height': maxHeight,
  '--approval-card-content-overflow': 'auto',
});

const getVisibleContent = (container: HTMLElement) =>
  container.querySelector<HTMLElement>(`.${styles.content}:not([hidden] *)`);

export const ApprovalCard = Object.assign(ApprovalCardComponent, {
  getScrollStyle,
  getVisibleContent,
});
