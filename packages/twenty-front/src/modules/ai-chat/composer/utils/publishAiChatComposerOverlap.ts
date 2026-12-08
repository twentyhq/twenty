import { isDefined } from 'twenty-shared/utils';

import { AI_CHAT_COMPOSER_OVERLAP_CSS_VARIABLE } from '@/ai-chat/constants/AiChatComposerOverlapCssVariable';

export const publishAiChatComposerOverlap = (
  composerElement: HTMLElement | null,
) => {
  const containerElement = composerElement?.parentElement;

  if (!isDefined(composerElement) || !isDefined(containerElement)) {
    return;
  }

  const resizeObserver = new ResizeObserver(() =>
    containerElement.style.setProperty(
      AI_CHAT_COMPOSER_OVERLAP_CSS_VARIABLE,
      `${composerElement.offsetHeight}px`,
    ),
  );

  resizeObserver.observe(composerElement);

  return () => {
    resizeObserver.disconnect();
    containerElement.style.removeProperty(
      AI_CHAT_COMPOSER_OVERLAP_CSS_VARIABLE,
    );
  };
};
