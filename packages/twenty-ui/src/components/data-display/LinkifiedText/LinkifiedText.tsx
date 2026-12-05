import { useRender } from '@base-ui/react/use-render';
import { isNonEmptyString } from '@sniptt/guards';
import { type MouseEvent } from 'react';

import { getSafeUrl } from '@ui/utilities/utils/getSafeUrl';

import { linkifyText } from './internal/linkifyText';
import styles from './LinkifiedText.module.scss';
import { type LinkifiedTextProps } from './types/LinkifiedTextProps';

const stopPropagation = (event: MouseEvent<HTMLAnchorElement>) =>
  event.stopPropagation();

export const LinkifiedText = ({
  children,
  render,
  ref,
  ...props
}: LinkifiedTextProps) => {
  const text = children ?? '';

  return useRender({
    defaultTagName: 'span',
    render,
    ref,
    enabled: isNonEmptyString(text),
    props: {
      ...props,
      children: linkifyText(text).map((segment, index) =>
        segment.type === 'link' ? (
          <a
            key={index}
            className={styles.link}
            href={getSafeUrl(segment.content)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={stopPropagation}
          >
            {segment.content}
          </a>
        ) : (
          segment.content
        ),
      ),
    },
  });
};
