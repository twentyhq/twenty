import { isDefined } from 'twenty-shared/utils';

import { getAiChatPageThreadId } from '@/ai-chat/utils/getAiChatPageThreadId';
import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';

export const getAiChatPagePanePosition = ({
  pane,
  newAiChatThreadId,
}: {
  pane: Pick<PaneContextValue, 'getLocation' | 'panePosition'> | null;
  newAiChatThreadId: string;
}) => {
  const panePathname = pane?.getLocation()?.pathname;

  if (!isDefined(pane) || !isDefined(panePathname)) {
    return null;
  }

  return isDefined(
    getAiChatPageThreadId({ pathname: panePathname, newAiChatThreadId }),
  )
    ? pane.panePosition
    : null;
};
