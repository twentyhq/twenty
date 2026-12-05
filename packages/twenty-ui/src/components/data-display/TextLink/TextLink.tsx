import { useRender } from '@base-ui/react/use-render';
import { isNumber } from '@sniptt/guards';
import { clsx } from 'clsx';
import { type CSSProperties } from 'react';

import { isDefined } from '@ui/utilities/utils/isDefined';
import { getSafeUrl } from '@ui/utilities/utils/getSafeUrl';

import styles from './TextLink.module.scss';
import { type TextLinkProps } from './types/TextLinkProps';

export const TextLink = ({
  href,
  maxWidth,
  render,
  ref,
  className,
  style,
  ...props
}: TextLinkProps) =>
  useRender({
    defaultTagName: 'a',
    render,
    ref,
    props: {
      target: '_blank',
      rel: 'noopener noreferrer',
      ...props,
      href: getSafeUrl(href),
      className: clsx(styles.textLink, className),
      style: {
        ...(isDefined(maxWidth)
          ? {
              '--tw-text-link-max-width': isNumber(maxWidth)
                ? `${maxWidth}px`
                : maxWidth,
            }
          : {}),
        ...style,
      } as CSSProperties,
    },
  });
