import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

export const getAiChatApprovalDragHandle = (target: Element) => {
  const edge = target.closest<HTMLElement>(
    doNotTranslate('[data-stack-index]'),
  );

  if (isDefined(edge)) {
    return { edge };
  }

  if (
    !target.closest(doNotTranslate('[data-approval-card-header]')) ||
    target.closest(
      doNotTranslate(
        'button, a, input, select, textarea, [role="button"], [contenteditable]',
      ),
    )
  ) {
    return null;
  }

  return { edge: null };
};
