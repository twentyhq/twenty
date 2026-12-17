import { clsx } from 'clsx';
import { type PointerEvent, useContext } from 'react';

import { Card } from '@ui/primitives/surfaces/Card/Card';
import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';
import { isRenderableSlot } from '@ui/utilities/internal/isRenderableSlot';
import { isDefined } from '@ui/utilities/utils/isDefined';

import styles from './ApprovalCard.module.scss';
import { ApprovalCardHeaderDrag } from './internal/ApprovalCardHeaderDrag';
import { ApprovalCardHeaderDragContext } from './internal/ApprovalCardHeaderDragContext';
import { ApprovalCardHeightLimit } from './internal/ApprovalCardHeightLimit';
import { type ApprovalCardProps } from './types/ApprovalCardProps';

const HEADER_CONTROL_SELECTOR = doNotTranslate(
  'button, a[href], input, select, textarea, [contenteditable]',
);

const observeContentOverflow = (content: HTMLDivElement | null) => {
  if (!isDefined(content) || !isDefined(globalThis.ResizeObserver)) {
    return;
  }

  const updateKeyboardAccess = () => {
    if (content.scrollHeight > content.clientHeight) {
      content.tabIndex = 0;
    } else {
      content.removeAttribute('tabindex');
    }
  };
  const observer = new ResizeObserver(updateKeyboardAccess);

  updateKeyboardAccess();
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
  const headerDrag = useContext(ApprovalCardHeaderDragContext);
  const isHeaderDraggable = isDefined(headerDrag) && !headerDrag.disabled;
  const hasHeader = isRenderableSlot(title) || isRenderableSlot(icon);

  const handleHeaderPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (
      event.target instanceof Element &&
      isDefined(event.target.closest(HEADER_CONTROL_SELECTOR))
    ) {
      return;
    }

    headerDrag?.onPointerDown(event);
  };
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
          <div
            data-draggable={isHeaderDraggable || undefined}
            data-grabbed={
              (isHeaderDraggable && headerDrag.isGrabbed) || undefined
            }
            className={styles.header}
            onPointerDown={
              isHeaderDraggable ? handleHeaderPointerDown : undefined
            }
          >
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

export const ApprovalCard = Object.assign(ApprovalCardComponent, {
  HeightLimit: ApprovalCardHeightLimit,
  HeaderDrag: ApprovalCardHeaderDrag,
});
