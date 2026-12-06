import { useRender } from '@base-ui/react/use-render';
import { isNonEmptyString } from '@sniptt/guards';
import { type MouseEvent } from 'react';

import { getSafeUrl } from '@ui/utilities/utils/getSafeUrl';

import { splitTextIntoLinkSegments } from './internal/splitTextIntoLinkSegments';
import styles from './AutoLinkText.module.scss';
import { type AutoLinkTextProps } from './types/AutoLinkTextProps';

const stopPropagation = (event: MouseEvent<HTMLAnchorElement>) =>
  event.stopPropagation();

export const AutoLinkText = ({
  children,
  render,
  ref,
  ...props
}: AutoLinkTextProps) => {
  return useRender({
    defaultTagName: 'span',
    render,
    ref,
    enabled: isNonEmptyString(children),
    props: {
      ...props,
      children: splitTextIntoLinkSegments(children).map((segment, index) =>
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
