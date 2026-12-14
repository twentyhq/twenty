import { useRender } from '@base-ui/react/use-render';
import { isInteger } from '@sniptt/guards';
import { clsx } from 'clsx';

import { IconButton } from '@ui/components/input/IconButton/IconButton';
import { LightIconButton } from '@ui/components/input/LightIconButton/LightIconButton';
import { IconChevronLeft, IconChevronRight } from '@ui/icon';
import { Text } from '@ui/primitives/typography/Text/Text';

import styles from './CountPager.module.scss';
import { type CountPagerProps } from './types/CountPagerProps';

export const CountPager = ({
  index,
  count,
  onIndexChange,
  positionText,
  previousLabel,
  nextLabel,
  disabled = false,
  orientation = 'horizontal',
  isCompact = false,
  isFocusableAtBoundary = false,
  positionPlacement = 'between',
  render,
  ref,
  className,
  ...props
}: CountPagerProps) => {
  const PagerButton = isCompact ? IconButton : LightIconButton;
  const isVertical = orientation === 'vertical';
  const isIndexInRange =
    isInteger(index) && isInteger(count) && index >= 0 && index < count;
  const isPreviousDisabled = disabled || !isIndexInRange || index === 0;
  const isNextDisabled = disabled || !isIndexInRange || index === count - 1;
  const canFocusBoundary =
    isFocusableAtBoundary && !disabled && isIndexInRange && count > 1;
  const widestPosition = `${count}/${count}`;
  const position = (
    <Text
      render={<span />}
      className={styles.position}
      style={
        isCompact && count >= 10
          ? { minInlineSize: `${widestPosition.length}ch` }
          : undefined
      }
      aria-live="polite"
      aria-atomic="true"
    >
      {positionText}
    </Text>
  );

  return useRender({
    render,
    ref,
    props: {
      role: 'group',
      ...props,
      className: clsx(styles.pager, className),
      'data-position-placement': positionPlacement,
      'data-orientation': orientation,
      'data-compact': isCompact || undefined,
      children: (
        <>
          {positionPlacement === 'start' && position}
          <PagerButton
            variant="ghost"
            size="sm"
            shape={isCompact && !isVertical ? 'round' : 'square'}
            focusableWhenDisabled={canFocusBoundary}
            disabled={isPreviousDisabled}
            onClick={() => onIndexChange(index - 1)}
            aria-label={previousLabel}
          >
            <IconChevronLeft className={styles.icon} />
          </PagerButton>
          {positionPlacement === 'between' && position}
          <PagerButton
            variant="ghost"
            size="sm"
            shape={isCompact && !isVertical ? 'round' : 'square'}
            focusableWhenDisabled={canFocusBoundary}
            disabled={isNextDisabled}
            onClick={() => onIndexChange(index + 1)}
            aria-label={nextLabel}
          >
            <IconChevronRight className={styles.icon} />
          </PagerButton>
        </>
      ),
    },
  });
};
