import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { getRecordShowPagePath } from '@/object-record/record-index/utils/getRecordShowPagePath';
import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';
import { isMatchingPathname } from '~/utils/isMatchingPathname';

export const isNewInboxThreadRecordPageOpenAtPathname = (pathname: string) => {
  const newInboxThreadPath = getRecordShowPagePath({
    objectNameSingular: StandardObjectNameSingular.InboxThread,
    recordId: AI_CHAT_NEW_THREAD_PATH_SEGMENT,
  });

  return Object.values(getPanePathnames(pathname))
    .filter(isDefined)
    .some((panePathname) =>
      isMatchingPathname(panePathname, newInboxThreadPath),
    );
};
