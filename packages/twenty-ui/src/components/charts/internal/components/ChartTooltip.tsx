import { isNonEmptyString } from '@sniptt/guards';
import { useContext } from 'react';

import { ChartLegendDot } from '@ui/components/charts/internal/components/ChartLegendDot';
import { ChartLabelsContext } from '@ui/components/charts/internal/contexts/ChartLabelsContext';
import { IconArrowUpRight } from '@ui/icon';
import { useTheme } from '@ui/theme';
import { isDefined } from '@ui/utilities/utils/isDefined';

import styles from './ChartTooltip.module.scss';

export type ChartTooltipItem = {
  key: string;
  label: string;
  formattedValue: string;
  value: number;
  dotColor: string;
};

type ChartTooltipProps = {
  items: ChartTooltipItem[];
  indexLabel?: string;
  highlightedKey?: string;
  onClick?: () => void;
};

export const ChartTooltip = ({
  items,
  indexLabel,
  highlightedKey,
  onClick,
}: ChartTooltipProps) => {
  const theme = useTheme();
  const { emptyLabel, clickHintLabel } = useContext(ChartLabelsContext);

  const filteredItems = items.filter(
    (item) => item.value !== 0 && isNonEmptyString(item.formattedValue),
  );

  const hasData = filteredItems.length > 0;
  const shouldHighlight = filteredItems.length > 1;
  const shouldShowClickFooter = hasData && isDefined(onClick);

  return (
    <div className={styles.tooltip}>
      <div
        className={styles.section}
        data-padded-top=""
        data-padded-bottom={shouldShowClickFooter ? undefined : ''}
      >
        <div className={styles.content}>
          {isNonEmptyString(indexLabel) && (
            <div className={styles.header}>{indexLabel}</div>
          )}
          <div className={styles.rows}>
            {hasData ? (
              filteredItems.map((item) => {
                const highlighted =
                  shouldHighlight && highlightedKey === item.key
                    ? ''
                    : undefined;
                const dimmed =
                  shouldHighlight &&
                  isDefined(highlightedKey) &&
                  highlightedKey !== item.key
                    ? ''
                    : undefined;

                return (
                  <div
                    key={item.key}
                    className={styles.row}
                    data-dimmed={dimmed}
                  >
                    <ChartLegendDot color={item.dotColor} />
                    <div className={styles.rowContent}>
                      <span
                        className={styles.label}
                        data-highlighted={highlighted}
                      >
                        {item.label}
                      </span>
                      <span
                        className={styles.value}
                        data-highlighted={highlighted}
                      >
                        {item.formattedValue}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <span className={styles.empty}>{emptyLabel}</span>
            )}
          </div>
        </div>
      </div>
      {shouldShowClickFooter && (
        <>
          <div className={styles.separator} />
          <div className={styles.section} data-padded-bottom="">
            <button type="button" className={styles.link} onClick={onClick}>
              <span>{clickHintLabel}</span>
              <IconArrowUpRight size={theme.icon.size.sm} />
            </button>
          </div>
        </>
      )}
    </div>
  );
};
