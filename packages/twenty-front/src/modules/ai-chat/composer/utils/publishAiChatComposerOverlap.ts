import { type RefObject } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { AI_CHAT_COMPOSER_OVERLAP_CSS_VARIABLE } from '@/ai-chat/constants/AiChatComposerOverlapCssVariable';

export const publishAiChatComposerOverlap = ({
  composerElement,
  overlapContainerRef,
}: {
  composerElement: HTMLElement | null;
  overlapContainerRef: RefObject<HTMLElement | null>;
}) => {
  if (!isDefined(composerElement)) {
    return;
  }

  const resizeObserver = new ResizeObserver(() =>
    overlapContainerRef.current?.style.setProperty(
      AI_CHAT_COMPOSER_OVERLAP_CSS_VARIABLE,
      `${composerElement.offsetHeight}px`,
    ),
  );

  resizeObserver.observe(composerElement);

  return () => {
    resizeObserver.disconnect();
    overlapContainerRef.current?.style.removeProperty(
      AI_CHAT_COMPOSER_OVERLAP_CSS_VARIABLE,
    );
  };
};
