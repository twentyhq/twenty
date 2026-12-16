import { animated, easings, useTransition } from '@react-spring/web';
import { type MouseEvent, useContext, useState } from 'react';

import { ChartLegendDot } from '@ui/components/charts/internal/components/ChartLegendDot';
import { LEGEND_ITEM_ESTIMATED_WIDTH } from '@ui/components/charts/internal/constants/LegendItemEstimatedWidth';
import { LEGEND_PAGINATION_CONTROLS_WIDTH } from '@ui/components/charts/internal/constants/LegendPaginationControlsWidth';
import { ChartLabelsContext } from '@ui/components/charts/internal/contexts/ChartLabelsContext';
import { useElementSize } from '@ui/components/charts/internal/hooks/useElementSize';
import { LightIconButton } from '@ui/components/input/LightIconButton/LightIconButton';
import { IconChevronLeft, IconChevronRight } from '@ui/icon';
import { OverflowingTextWithTooltip } from '@ui/primitives/typography/OverflowingTextWithTooltip/OverflowingTextWithTooltip';
import { useTheme } from '@ui/theme';

import styles from './ChartLegend.module.scss';

export type ChartLegendItem = {
  id: string;
  label: string;
  color: string;
};

type ChartLegendProps = {
  items: ChartLegendItem[];
  hiddenIds: string[];
  isInteractive: boolean;
  onToggle: (itemId: string) => void;
  onHighlight: (itemId: string | null) => void;
};

const toDataFlag = (value: boolean) => (value ? '' : undefined);

export const ChartLegend = ({
  items,
  hiddenIds,
  isInteractive,
  onToggle,
  onHighlight,
}: ChartLegendProps) => {
  const theme = useTheme();
  const { previousLabel, nextLabel } = useContext(ChartLabelsContext);
  const { ref: containerRef, width: containerWidth } =
    useElementSize<HTMLDivElement>();

  const availableWidth = containerWidth - LEGEND_PAGINATION_CONTROLS_WIDTH;
  const itemsPerPage = Math.max(
    1,
    Math.floor(availableWidth / LEGEND_ITEM_ESTIMATED_WIDTH),
  );

  const [pagination, setPagination] = useState({
    page: 0,
    itemsPerPage,
    direction: 1,
  });

  const currentPage =
    pagination.itemsPerPage === itemsPerPage ? pagination.page : 0;

  const needsPagination = items.length > itemsPerPage;
  const totalPages = Math.ceil(items.length / itemsPerPage);
  const safeCurrentPage = Math.min(currentPage, Math.max(0, totalPages - 1));
  const startIndex = safeCurrentPage * itemsPerPage;
  const visibleItems = needsPagination
    ? items.slice(startIndex, startIndex + itemsPerPage)
    : items;

  const motionConfig = {
    duration: theme.animation.duration.normal * 1000,
    easing: easings.easeInOutQuad,
  };

  const legendTransition = useTransition(items.length > 1, {
    initial: null,
    from: { y: 10, opacity: 0 },
    enter: { y: 0, opacity: 1 },
    leave: { y: 10, opacity: 0 },
    config: motionConfig,
  });

  const slideOffset = availableWidth * pagination.direction;

  const pageTransition = useTransition(safeCurrentPage, {
    initial: null,
    from: { x: slideOffset },
    enter: { x: 0 },
    leave: { x: -slideOffset },
    config: motionConfig,
  });

  const goToPage = (
    event: MouseEvent<HTMLButtonElement>,
    page: number,
    direction: number,
  ) => {
    event.stopPropagation();
    setPagination({ page, itemsPerPage, direction });
  };

  return legendTransition(
    (legendStyle, isShown) =>
      isShown && (
        <animated.div className={styles.wrapper} style={legendStyle}>
          <div
            ref={containerRef}
            className={styles.legend}
            data-paginated={toDataFlag(needsPagination)}
          >
            {needsPagination && (
              <div className={styles.pagination}>
                <LightIconButton
                  onClick={(event) =>
                    goToPage(event, Math.max(0, safeCurrentPage - 1), -1)
                  }
                  disabled={safeCurrentPage === 0}
                  emphasis="subtle"
                  aria-label={previousLabel}
                >
                  <IconChevronLeft />
                </LightIconButton>
                <span className={styles.pageIndicator}>
                  {safeCurrentPage + 1}/{totalPages}
                </span>
                <LightIconButton
                  onClick={(event) =>
                    goToPage(
                      event,
                      Math.min(totalPages - 1, safeCurrentPage + 1),
                      1,
                    )
                  }
                  disabled={safeCurrentPage === totalPages - 1}
                  aria-label={nextLabel}
                >
                  <IconChevronRight />
                </LightIconButton>
              </div>
            )}
            <div className={styles.clip}>
              {pageTransition((pageStyle, page, transition) => (
                <animated.div
                  className={styles.items}
                  style={pageStyle}
                  data-paginated={toDataFlag(needsPagination)}
                  data-leaving={toDataFlag(transition.phase === 'leave')}
                >
                  {(page === safeCurrentPage
                    ? visibleItems
                    : items.slice(
                        page * itemsPerPage,
                        (page + 1) * itemsPerPage,
                      )
                  ).map((item) => {
                    const isHidden = hiddenIds.includes(item.id);

                    const content = (
                      <>
                        <span
                          className={styles.dot}
                          data-hidden={toDataFlag(isHidden)}
                        >
                          <ChartLegendDot color={item.color} />
                        </span>
                        <span
                          className={styles.label}
                          data-paginated={toDataFlag(needsPagination)}
                          data-hidden={toDataFlag(isHidden)}
                        >
                          <OverflowingTextWithTooltip text={item.label} />
                        </span>
                      </>
                    );

                    if (!isInteractive) {
                      return (
                        <div
                          key={item.id}
                          className={styles.item}
                          data-paginated={toDataFlag(needsPagination)}
                        >
                          {content}
                        </div>
                      );
                    }

                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={styles.item}
                        aria-pressed={!isHidden}
                        data-interactive=""
                        data-paginated={toDataFlag(needsPagination)}
                        onClick={() => onToggle(item.id)}
                        onMouseEnter={() => onHighlight(item.id)}
                        onMouseLeave={() => onHighlight(null)}
                      >
                        {content}
                      </button>
                    );
                  })}
                </animated.div>
              ))}
            </div>
          </div>
        </animated.div>
      ),
  );
};
