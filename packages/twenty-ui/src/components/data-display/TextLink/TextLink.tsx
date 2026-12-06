import { useRender } from '@base-ui/react/use-render';
import { clsx } from 'clsx';

import { getSafeUrl } from '@ui/utilities/utils/getSafeUrl';

import styles from './TextLink.module.scss';
import { type TextLinkProps } from './types/TextLinkProps';

export const TextLink = ({
  href,
  render,
  ref,
  className,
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
    },
  });
