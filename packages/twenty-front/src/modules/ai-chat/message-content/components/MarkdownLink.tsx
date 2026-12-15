import { isString } from '@sniptt/guards';
import { type ReactNode } from 'react';
import { getSafeUrl, isDefined } from 'twenty-shared/utils';

import { InternalMarkdownLink } from '@/ai-chat/message-content/components/InternalMarkdownLink';
import { getBareUrlLabel } from '@/ai-chat/message-content/utils/getBareUrlLabel';
import { getInternalAppPath } from '@/ai-chat/message-content/utils/getInternalAppPath';

type MarkdownLinkProps = {
  href?: string;
  title?: string;
  children?: ReactNode;
  renderText: (children: ReactNode) => ReactNode;
};

export const MarkdownLink = ({
  href,
  title,
  children,
  renderText,
}: MarkdownLinkProps) => {
  const isBareUrl =
    isDefined(href) &&
    isString(children) &&
    [children, `https://${children}`, `http://${children}`].includes(href);
  const internalAppPath = getInternalAppPath({
    href,
    appOrigin: window.location.origin,
  });

  if (isDefined(internalAppPath)) {
    return (
      <InternalMarkdownLink
        appPath={internalAppPath}
        isBareUrl={isBareUrl}
        title={title}
        renderText={renderText}
      >
        {children}
      </InternalMarkdownLink>
    );
  }

  const safeUrl = getSafeUrl(href);

  if (!isDefined(safeUrl)) {
    return <span>{renderText(children)}</span>;
  }

  return (
    <a
      className="markdown-link"
      href={safeUrl}
      title={title}
      target="_blank"
      rel="noopener noreferrer"
    >
      {renderText(isBareUrl ? getBareUrlLabel(safeUrl) : children)}
    </a>
  );
};
