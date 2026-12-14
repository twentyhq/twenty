import { type RefObject, useLayoutEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { ApprovalCard } from 'twenty-ui/components/feedback';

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

    const content = ApprovalCard.getVisibleContent(scroller);

    scroller.scrollTop = 0;
    if (isDefined(content)) {
      content.scrollTop = 0;
    }
  }, [activeCardId, scrollerRef]);

  return null;
};
