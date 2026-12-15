import { isNonEmptyString } from '@sniptt/guards';
import { clsx } from 'clsx';
import { type MouseEvent } from 'react';

import { Chip } from '@ui/primitives/data-display/Chip/Chip';
import { OverflowingTextTooltipModeProvider } from '@ui/primitives/typography/OverflowingTextWithTooltip/OverflowingTextTooltipModeProvider';
import { getSafeUrl } from '@ui/utilities/utils/getSafeUrl';

import { ChipLinkAnchor } from './internal/ChipLinkAnchor';
import styles from './ChipLink.module.scss';
import { type ChipLinkProps } from './types/ChipLinkProps';

export const ChipLink = ({
  href,
  children,
  color = 'primary',
  startElement,
  dir = 'auto',
  onClick,
  className,
  style,
  render,
  ref,
  ...props
}: ChipLinkProps) => {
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
        startElement={startElement}
        className={clsx(styles.chipLink, className)}
        style={style}
        render={(chipProps) => (
          <ChipLinkAnchor
            target="_blank"
            rel="noopener noreferrer"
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
