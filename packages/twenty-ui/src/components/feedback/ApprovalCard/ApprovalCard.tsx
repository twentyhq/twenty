import { isNonEmptyString } from '@sniptt/guards';
import { clsx } from 'clsx';
import { useContext, useEffect } from 'react';

import { CountPager } from '@ui/components/navigation/CountPager/CountPager';
import { Card } from '@ui/primitives/surfaces/Card/Card';
import { Tooltip } from '@ui/primitives/surfaces/Tooltip/Tooltip';
import { isRenderableSlot } from '@ui/utilities/internal/isRenderableSlot';
import { isDefined } from '@ui/utilities/utils/isDefined';

import styles from './ApprovalCard.module.scss';
import { ApprovalCardPagerContext } from './internal/ApprovalCardPagerContext';
import { type ApprovalCardProps } from './types/ApprovalCardProps';

export const ApprovalCard = ({
  title,
  icon,
  contentVariant = 'boxed',
  hint,
  actions,
  className,
  children,
  ...props
}: ApprovalCardProps) => {
  const pager = useContext(ApprovalCardPagerContext);
  const onPagerDrawnChange = pager?.onDrawnChange;
  const hasHeader = isRenderableSlot(title) || isRenderableSlot(icon);
  const hasContent = isRenderableSlot(children);
  const hasFooter =
    isRenderableSlot(hint) || isRenderableSlot(actions) || isDefined(pager);

  useEffect(() => {
    if (!isDefined(onPagerDrawnChange)) {
      return;
    }

    onPagerDrawnChange(true);

    return () => onPagerDrawnChange(false);
  }, [onPagerDrawnChange]);

  const renderContent = () => {
    if (contentVariant === 'plain') {
      return children;
    }

    return (
      <div
        className={clsx(
          styles.content,
          contentVariant === 'list' && styles.contentList,
        )}
      >
        {children}
      </div>
    );
  };

  const renderPager = () => {
    if (!isDefined(pager)) {
      return null;
    }

    const {
      tooltip,
      onDrawnChange: _onDrawnChange,
      ...countPagerProps
    } = pager;
    const countPager = <CountPager {...countPagerProps} />;

    return isNonEmptyString(tooltip) ? (
      <Tooltip content={tooltip} side="top">
        {countPager}
      </Tooltip>
    ) : (
      countPager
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
        {hasContent && (
          <ApprovalCardPagerContext.Provider value={null}>
            {renderContent()}
          </ApprovalCardPagerContext.Provider>
        )}
        {hasFooter && (
          <div className={styles.footer}>
            {isRenderableSlot(hint) && (
              <div className={styles.hint}>{hint}</div>
            )}
            {renderPager()}
            {actions}
          </div>
        )}
      </div>
    </Card.Root>
  );
};
