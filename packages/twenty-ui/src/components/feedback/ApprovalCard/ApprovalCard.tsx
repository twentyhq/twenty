import { clsx } from 'clsx';

import { Card } from '@ui/primitives/surfaces/Card/Card';
import { isRenderableSlot } from '@ui/utilities/internal/isRenderableSlot';

import styles from './ApprovalCard.module.scss';
import { type ApprovalCardProps } from './types/ApprovalCardProps';

export const ApprovalCard = ({
  title,
  icon,
  titleEndElement,
  headerEndElement,
  description,
  isTitleTruncated = true,
  contentVariant = 'boxed',
  outcome,
  hint,
  actions,
  isPadded = true,
  className,
  children,
  ...props
}: ApprovalCardProps) => {
  const hasTitleRow =
    isRenderableSlot(title) ||
    isRenderableSlot(icon) ||
    isRenderableSlot(titleEndElement) ||
    isRenderableSlot(headerEndElement);
  const hasDescription = isRenderableSlot(description);
  const hasContent = isRenderableSlot(children);
  const hasFooter = isRenderableSlot(hint) || isRenderableSlot(actions);

  return (
    <Card.Root {...props} className={clsx(styles.root, className)} fullWidth>
      <div className={clsx(styles.layout, !isPadded && styles.layoutUnpadded)}>
        {(hasTitleRow || hasDescription) && (
          <div className={styles.header}>
            {hasTitleRow && (
              <div className={styles.titleRow}>
                {isRenderableSlot(icon) && (
                  <span className={styles.icon} aria-hidden="true">
                    {icon}
                  </span>
                )}
                <span className={styles.titleContent}>
                  {isRenderableSlot(title) && (
                    <span
                      className={clsx(
                        styles.title,
                        isTitleTruncated
                          ? styles.titleTruncated
                          : styles.titleWrapped,
                      )}
                    >
                      {title}
                    </span>
                  )}
                  {titleEndElement}
                </span>
                {isRenderableSlot(headerEndElement) && (
                  <span className={styles.headerEnd}>{headerEndElement}</span>
                )}
              </div>
            )}
            {hasDescription && (
              <span className={styles.description}>{description}</span>
            )}
          </div>
        )}
        {hasContent &&
          (contentVariant === 'plain' ? (
            children
          ) : (
            <div
              className={clsx(
                styles.content,
                contentVariant === 'boxedFlush' && styles.contentFlush,
              )}
            >
              {children}
            </div>
          ))}
        {outcome}
        {hasFooter && (
          <div className={styles.footer}>
            {isRenderableSlot(hint) && (
              <span className={styles.hint}>{hint}</span>
            )}
            {actions}
          </div>
        )}
      </div>
    </Card.Root>
  );
};
