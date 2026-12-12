import { isNonEmptyString } from '@sniptt/guards';
import { type ReactNode } from 'react';
import { getUrlSafely, isDefined } from 'twenty-shared/utils';

import { MarkdownLink } from '@/ai-chat/message-content/components/MarkdownLink';
import { REACT_APP_SERVER_BASE_URL } from '~/config';

type MarkdownImageProps = {
  src?: string;
  alt?: string;
  title?: string;
};

const renderLinkText = (children: ReactNode) => children;

const isServerOriginUrl = (url: string) => {
  const serverOrigin = getUrlSafely(REACT_APP_SERVER_BASE_URL)?.origin;

  return isDefined(serverOrigin) && getUrlSafely(url)?.origin === serverOrigin;
};

export const MarkdownImage = ({ src, alt, title }: MarkdownImageProps) => {
  if (isDefined(src) && isServerOriginUrl(src)) {
    return <img className="markdown-image" src={src} alt={alt} title={title} />;
  }

  return (
    <MarkdownLink href={src} title={title} renderText={renderLinkText}>
      {isNonEmptyString(alt) ? alt : src}
    </MarkdownLink>
  );
};
