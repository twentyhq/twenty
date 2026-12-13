import { useRender } from '@base-ui/react/use-render';
import { isInteger } from '@sniptt/guards';
import { clsx } from 'clsx';

import { LightIconButton } from '@ui/components/input/LightIconButton/LightIconButton';
import {
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
} from '@ui/icon';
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
  compact = false,
  positionPlacement = 'between',
  render,
  ref,
  className,
  ...props
}: CountPagerProps) => {
  const isVertical = orientation === 'vertical';
  const hasVerticalIcons =
    isVertical && (!compact || positionPlacement === 'start');
  const PreviousIcon = hasVerticalIcons ? IconChevronUp : IconChevronLeft;
  const NextIcon = hasVerticalIcons ? IconChevronDown : IconChevronRight;
  const isIndexInRange =
    isInteger(index) && isInteger(count) && index >= 0 && index < count;
  const isPreviousDisabled = disabled || !isIndexInRange || index === 0;
  const isNextDisabled = disabled || !isIndexInRange || index === count - 1;
  const position = (
    <Text
      render={<span />}
      className={styles.position}
      style={
        compact && count >= 10
          ? { minInlineSize: `${String(count).length * 2 + 1}ch` }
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
      'data-compact': compact || undefined,
      children: (
        <>
          {positionPlacement === 'start' && position}
          <LightIconButton
            size="sm"
            shape={compact && !isVertical ? 'round' : 'square'}
            focusableWhenDisabled={compact && !disabled && isIndexInRange}
            disabled={isPreviousDisabled}
            onClick={() => onIndexChange(index - 1)}
            aria-label={previousLabel}
          >
            <PreviousIcon className={styles.icon} />
          </LightIconButton>
          {positionPlacement === 'between' && position}
          <LightIconButton
            size="sm"
            shape={compact && !isVertical ? 'round' : 'square'}
            focusableWhenDisabled={compact && !disabled && isIndexInRange}
            disabled={isNextDisabled}
            onClick={() => onIndexChange(index + 1)}
            aria-label={nextLabel}
          >
            <NextIcon className={styles.icon} />
          </LightIconButton>
        </>
      ),
    },
  });
};
