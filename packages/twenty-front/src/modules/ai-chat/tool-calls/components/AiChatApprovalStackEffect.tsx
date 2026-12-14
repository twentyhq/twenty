import { type RefObject, useLayoutEffect } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

type AiChatApprovalStackEffectProps = {
  activeCardId: string | undefined;
  scrollerRef: RefObject<HTMLDivElement | null>;
};

export const AiChatApprovalStackEffect = ({
  activeCardId,
  scrollerRef,
}: AiChatApprovalStackEffectProps) => {
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;

    if (!isDefined(scroller)) {
      return;
    }

    const content = scroller.querySelector<HTMLElement>(
      doNotTranslate(':scope > :not([hidden]) [data-approval-card-content]'),
    );

    scroller.scrollTop = 0;
    if (isDefined(content)) {
      content.scrollTop = 0;
    }
  }, [activeCardId, scrollerRef]);

  return null;
};
