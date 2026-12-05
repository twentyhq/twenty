import { isNonEmptyString } from '@sniptt/guards';
import { clsx } from 'clsx';
import { type MouseEvent } from 'react';

import { Chip } from '@ui/primitives/data-display/Chip/Chip';
import { OverflowingTextTooltipModeProvider } from '@ui/primitives/typography/OverflowingTextWithTooltip/OverflowingTextTooltipModeProvider';
import { getSafeUrl } from '@ui/utilities/utils/getSafeUrl';

import { RoundedLinkAnchor } from './internal/RoundedLinkAnchor';
import styles from './RoundedLink.module.scss';
import { type RoundedLinkProps } from './types/RoundedLinkProps';

export const RoundedLink = ({
  href,
  children,
  color = 'primary',
  dir = 'auto',
  onClick,
  className,
  style,
  render,
  ref,
  ...props
}: RoundedLinkProps) => {
  if (!isNonEmptyString(children)) {
    return null;
  }

  // Chips usually sit inside clickable rows or cells; opening the link must not also trigger them.
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.stopPropagation();
    onClick?.(event);
  };

  return (
    <OverflowingTextTooltipModeProvider mode="disabled">
      <Chip
        variant="outline"
        shape="round"
        color={color}
        dir={dir}
        clickable
        className={clsx(styles.roundedLink, className)}
        style={style}
        render={(chipProps) => (
          <RoundedLinkAnchor
            target="_blank"
            rel="noreferrer"
            {...props}
            {...chipProps}
            href={getSafeUrl(href)}
            onClick={handleClick}
            ref={ref}
            render={render}
          />
        )}
      >
        <span dir={dir}>{children}</span>
      </Chip>
    </OverflowingTextTooltipModeProvider>
  );
};
